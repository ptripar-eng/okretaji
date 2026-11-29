"""Refresh the latest published main-race classifications for the site."""
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OUT = Path(__file__).resolve().parents[1] / "race-results.json"
F1 = "https://api.jolpi.ca/ergast/f1"
MOTOGP = "https://api.motogp.pulselive.com/motogp/v1/results"
TODAY = datetime.now(timezone.utc).date()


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


def motogp():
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
            race = next((session for session in sessions if session["type"] == "RAC"), None)
            if race is None or race["status"].upper() not in {"FINISHED", "OFFICIAL", "PROVISIONAL"}:
                continue
            payload = get(f'{MOTOGP}/session/{race["id"]}/classification', seasonYear=year, test="false")
            rows = [{
                "position": rider["position"] or "—",
                "driver": rider["rider"]["full_name"],
                "team": (rider["team"] or {}).get("name", ""),
                "points": rider["points"] or 0,
            } for rider in payload["classification"] or []]
            if valid_rows(rows):
                return {"name": event["sponsored_name"] or event["name"], "date": race["date"][:10], "rows": rows}


def valid_rows(rows):
    return len(rows) > 3 and [str(row["position"]) for row in rows[:3]] == ["1", "2", "3"] and all(
        row["driver"].strip() for row in rows
    )


def main():
    previous = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    results = previous.copy()
    sources = {"f1": formula_one, "motogp": motogp}
    failures = []
    with ThreadPoolExecutor(max_workers=len(sources)) as pool:
        pending = {series: pool.submit(fetch) for series, fetch in sources.items()}
        for series, future in pending.items():
            try:
                result = future.result()
                if result is None or not valid_rows(result["rows"]) or date.fromisoformat(result["date"]) > TODAY:
                    raise ValueError("No complete finished race classification")
                if result["date"] >= previous.get(series, {}).get("date", ""):
                    results[series] = result
                print(f'{series}: {result["name"]}, {len(result["rows"])} entries')
            except (OSError, ValueError, KeyError, TypeError) as error:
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
