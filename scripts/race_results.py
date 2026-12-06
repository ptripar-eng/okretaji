"""Refresh the latest published race and practice classifications for the site."""
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OUT = Path(__file__).resolve().parents[1] / "race-results.json"
F1 = "https://api.jolpi.ca/ergast/f1"
MOTOGP = "https://api.motogp.pulselive.com/motogp/v1/results"
OPENF1 = "https://api.openf1.org/v1"
NOW = datetime.now(timezone.utc)
TODAY = NOW.date()
FINISHED = {"FINISHED", "OFFICIAL", "PROVISIONAL"}


def get(url, **params):
    if params:
        url += "?" + urlencode(params)
    request = Request(url, headers={"User-Agent": "Okretaji/1.0 (https://okretaji.com)"})
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def formula_one():
    for season in (TODAY.year, TODAY.year - 1):
        payload = get(f"{F1}/{season}/last/results/", limit=100)["MRData"]
        races = payload["RaceTable"]["Races"]
        if not races:
            continue
        race = races[0]
        results = race["Results"]
        if len(results) != int(payload["total"]):
            raise ValueError("Incomplete F1 results response")
        rows = []
        for result in results:
            driver = result["Driver"]
            rows.append({
                "position": result["positionText"],
                "driver": f'{driver["givenName"]} {driver["familyName"]}',
                "team": result["Constructor"]["name"],
                "points": float(result["points"]),
            })
        return {"name": race["raceName"], "date": race["date"], "rows": rows}


def motogp_weekends():
    seasons = {season["year"]: season["id"] for season in get(f"{MOTOGP}/seasons")}
    for year in (TODAY.year, TODAY.year - 1):
        if year not in seasons:
            continue
        events = get(f"{MOTOGP}/events", seasonUuid=seasons[year])
        candidates = sorted(
            (event for event in events if not event["test"] and date.fromisoformat(event["date_start"]) <= TODAY),
            key=lambda event: event["date_end"], reverse=True,
        )
        for event in candidates:
            categories = get(f"{MOTOGP}/categories", eventUuid=event["id"])
            category = next((category for category in categories if category["legacy_id"] == 3), None)
            if category is None:
                continue
            sessions = get(f"{MOTOGP}/sessions", eventUuid=event["id"], categoryUuid=category["id"])
            yield year, event["sponsored_name"] or event["name"], sessions


def motogp():
    for year, name, sessions in motogp_weekends():
        race = next((session for session in sessions if session["type"] == "RAC"), None)
        if race is None or race["status"].upper() not in FINISHED:
            continue
        payload = get(f'{MOTOGP}/session/{race["id"]}/classification', seasonYear=year, test="false")
        rows = [{
            "position": rider["position"] or "—",
            "driver": rider["rider"]["full_name"],
            "team": (rider["team"] or {}).get("name", ""),
            "points": rider["points"] or 0,
        } for rider in payload["classification"] or []]
        if valid_rows(rows):
            return {"name": name, "date": race["date"][:10], "rows": rows}


def lap_time(seconds):
    if seconds is None:
        return None
    minutes, millis = divmod(round(seconds * 1000), 60000)
    return f"{minutes}:{millis / 1000:06.3f}"


def formula_one_practice():
    for year in (TODAY.year, TODAY.year - 1):
        meetings = get(f"{OPENF1}/meetings", year=year)
        names = {m["meeting_key"]: m["meeting_name"] for m in meetings if m["meeting_name"].endswith("Grand Prix")}
        schedule = get(f"{OPENF1}/sessions", year=year, session_type="Practice")
        finished = sorted(
            (s for s in schedule if s["meeting_key"] in names
             and not s.get("is_cancelled") and datetime.fromisoformat(s["date_end"]) <= NOW),
            key=lambda s: s["date_start"], reverse=True,
        )
        if not finished:
            continue
        meeting = finished[0]["meeting_key"]
        sessions = []
        for session in finished:
            if session["meeting_key"] != meeting:
                continue
            key = session["session_key"]
            classification = get(f"{OPENF1}/session_result", session_key=key)
            if not classification:
                continue
            drivers = {d["driver_number"]: d for d in get(f"{OPENF1}/drivers", session_key=key)}
            rows = []
            for entry in sorted(classification, key=lambda e: e["position"] or float("inf")):
                driver = drivers[entry["driver_number"]]
                rows.append({
                    "position": entry["position"] or "—",
                    "driver": f'{driver["first_name"]} {driver["last_name"]}',
                    "team": driver.get("team_name") or "",
                    "time": lap_time(entry.get("duration")),
                })
            if valid_rows(rows) and rows[0]["time"]:
                sessions.append({"code": f'FP{session["session_name"].split()[-1]}',
                                 "start": session["date_start"], "rows": rows})
        return practice_weekend(names[meeting], sessions)


def motogp_practice():
    for year, name, schedule in motogp_weekends():
        sessions = []
        practices = [s for s in schedule if s["type"] in {"FP", "PR"} and s["status"].upper() in FINISHED]
        if not practices:
            continue
        for session in sorted(practices, key=lambda s: s["date"], reverse=True):
            payload = get(f'{MOTOGP}/session/{session["id"]}/classification', seasonYear=year, test="false")
            rows = [{
                "position": rider["position"] or "—",
                "driver": rider["rider"]["full_name"],
                "team": (rider["team"] or {}).get("name", ""),
                "time": (rider.get("best_lap") or {}).get("time"),
            } for rider in payload["classification"] or []]
            if valid_rows(rows) and rows[0]["time"]:
                code = f'FP{session["number"]}' if session["type"] == "FP" else "PR"
                sessions.append({"code": code, "start": session["date"], "rows": rows})
        return practice_weekend(name, sessions)


def practice_weekend(name, sessions):
    if sessions:
        return {"name": name, "date": sessions[0]["start"][:10], "sessions": sessions}


def valid_rows(rows):
    return len(rows) > 3 and [str(row["position"]) for row in rows[:3]] == ["1", "2", "3"] and all(
        row["driver"].strip() for row in rows
    )


def main():
    previous = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    results = previous.copy()
    sources = {
        "f1": formula_one, "motogp": motogp,
        "f1-practice": formula_one_practice, "motogp-practice": motogp_practice,
    }
    failures = []
    with ThreadPoolExecutor(max_workers=len(sources)) as pool:
        pending = {series: pool.submit(fetch) for series, fetch in sources.items()}
        for series, future in pending.items():
            try:
                result = future.result()
                if result is None or date.fromisoformat(result["date"]) > TODAY:
                    raise ValueError("No published classification")
                cached = previous.get(series, {})
                if "sessions" in result:
                    if result["sessions"][0]["start"] < cached.get("sessions", [{}])[0].get("start", ""):
                        continue
                    if cached.get("name") == result["name"]:
                        sessions = {s["start"]: s for s in cached["sessions"]
                                    if s["start"][:4] == result["date"][:4]}
                        sessions.update({s["start"]: s for s in result["sessions"]})
                        result["sessions"] = sorted(sessions.values(), key=lambda s: s["start"], reverse=True)
                elif not valid_rows(result["rows"]):
                    raise ValueError("Incomplete race classification")
                if result["date"] >= cached.get("date", ""):
                    results[series] = result
                print(f'{series}: {result["name"]}')
            except (OSError, ValueError, KeyError, TypeError, IndexError) as error:
                print(f"{series}: {error}")
                failures.append(series)
    if results != previous:
        temporary = OUT.with_suffix(".tmp")
        temporary.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temporary.replace(OUT)
    if failures:
        raise SystemExit(f"Sources to retry: {', '.join(failures)}")


if __name__ == "__main__":
    main()
