"""Refresh the latest published race and practice classifications for the site."""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from functools import lru_cache
from html import unescape
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OUT = Path(__file__).resolve().parents[1] / "race-results.json"
F1 = "https://www.formula1.com"
MOTOGP = "https://api.motogp.pulselive.com/motogp/v1/results"
NOW = datetime.now(timezone.utc)
TODAY = NOW.date()
FINISHED = {"FINISHED", "OFFICIAL", "PROVISIONAL"}


def get(url, **params):
    if params:
        url += "?" + urlencode(params)
    request = Request(url, headers={"User-Agent": "Okretaji/1.0 (https://okretaji.com)"})
    with urlopen(request, timeout=20) as response:
        return json.load(response)


@lru_cache
def f1_page(path):
    request = Request(F1 + path, headers={"User-Agent": "Okretaji/1.0 (https://okretaji.com)"})
    with urlopen(request, timeout=20) as response:
        return response.read().decode("utf-8")


def html_text(fragment):
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", fragment)).split())


def f1_weekends():
    for year in (TODAY.year, TODAY.year - 1):
        calendar = f1_page(f"/en/racing/{year}")
        cards = re.findall(r'<a\b[^>]*href="(/en/racing/\d{4}/[\w-]+)"[^>]*>(.*?)</a>', calendar, re.S)
        rounds = {}
        for path, card in cards:
            if not path.startswith(f"/en/racing/{year}/"):
                continue
            label = html_text(card)
            number = re.search(r"\bROUND (\d+)\b", label, re.I)
            dates = re.search(
                r"\b(\d{1,2})(?: ([A-Za-z]{3}))?\s*[-–]\s*\d{1,2} ([A-Za-z]{3})\b", label
            )
            if number and dates:
                day, start_month, end_month = dates.groups()
                start = datetime.strptime(f"{year} {start_month or end_month} {day}", "%Y %b %d").date()
                if start <= TODAY:
                    rounds[int(number[1])] = path
        if not rounds and year < TODAY.year:
            raise ValueError("No dated rounds in the official F1 calendar")
        for number in sorted(rounds, reverse=True):
            yield f1_weekend(rounds[number])


@lru_cache
def f1_weekend(path):
    page = f1_page(path)
    for block in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', page, re.S):
        data = json.loads(block)
        if data.get("@type") == "SportsEvent" and data.get("subEvent"):
            break
    else:
        raise ValueError(f"No official F1 schedule at {path}")

    links = re.findall(r'href="(/en/results/\d{4}/races/\d+/[\w-]+)/(race-result|practice/[123])"', page)
    return data["subEvent"], {session: base + "/" + session for base, session in links}


def f1_rows(path, practice=False):
    page = f1_page(path)
    for table in re.findall(r"<table\b[^>]*>(.*?)</table>", page, re.S):
        headers = [html_text(h).upper() for h in re.findall(r"<th\b[^>]*>(.*?)</th>", table, re.S)]
        if not {"POS.", "DRIVER", "TEAM"}.issubset(headers):
            continue
        value_column = next((h for h in headers if h.startswith("TIME")), None) if practice else "PTS."
        if value_column not in headers:
            continue
        rows = []
        for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S):
            cells = re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)
            if len(cells) != len(headers):
                continue
            fields = dict(zip(headers, cells))
            driver = re.sub(r'<span class="md:hidden">[^<]*</span>', "", fields["DRIVER"])
            result = {
                "position": html_text(fields["POS."]),
                "driver": html_text(driver),
                "team": html_text(fields["TEAM"]),
            }
            value = html_text(fields[value_column])
            if practice:
                result["time"] = f1_lap_time(value, rows[0]["time"] if rows else None)
            else:
                result["points"] = float(value or 0)
            rows.append(result)
        if valid_rows(rows) and (not practice or rows[0]["time"]):
            return rows
    return []


def f1_lap_time(value, leader):
    if re.fullmatch(r"\d+:\d{2}\.\d{3}", value):
        return value
    if leader and re.fullmatch(r"\+\d+\.\d{3}s", value):
        minutes, seconds = leader.split(":")
        millis = int(minutes) * 60000 + int(seconds.replace(".", "")) + int(value[1:-1].replace(".", ""))
        minutes, remainder = divmod(millis, 60000)
        return f"{minutes}:{remainder / 1000:06.3f}"
    return None


def formula_one():
    for schedule, links in f1_weekends():
        race = next((s for s in schedule if s["name"].startswith("Race - ")), None)
        if race is None or "race-result" not in links:
            continue
        start = datetime.fromisoformat(race["startDate"])
        if start > NOW:
            continue
        rows = f1_rows(links["race-result"])
        if rows:
            return {"name": race["name"].split(" - ", 1)[1], "date": start.date().isoformat(), "rows": rows}


def formula_one_practice():
    for schedule, links in f1_weekends():
        sessions = []
        name = None
        for session in schedule:
            match = re.match(r"Practice ([123]) - (.+)", session["name"])
            if not match or datetime.fromisoformat(session["endDate"]) > NOW:
                continue
            number, name = match.groups()
            path = links.get(f"practice/{number}")
            rows = f1_rows(path, practice=True) if path else []
            if rows:
                start = datetime.fromisoformat(session["startDate"]).isoformat()
                sessions.append({"code": f"FP{number}", "start": start, "rows": rows})
        if sessions:
            return practice_weekend(name, sorted(sessions, key=lambda s: s["start"], reverse=True))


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
                        sessions = {s["code"]: s for s in cached["sessions"]
                                    if s["start"][:4] == result["date"][:4]}
                        sessions.update({s["code"]: s for s in result["sessions"]})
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
