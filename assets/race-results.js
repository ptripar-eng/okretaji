(() => {
  const panels = [...document.querySelectorAll("[data-race-results]")];
  if (!panels.length) return;

  const language = document.documentElement.lang.split("-")[0];
  const labels = {
    hr: ["Poredak utrke", "Vozač", "Momčad", "Bodovi", "Rezultati trenutačno nisu dostupni."],
    en: ["Race classification", "Driver / rider", "Team", "Points", "Results are currently unavailable."],
    de: ["Rennergebnis", "Fahrer", "Team", "Punkte", "Ergebnisse derzeit nicht verfügbar."],
  };
  const [classification, driver, team, points, unavailable] = labels[language] || labels.hr;
  const practiceLabels = {
    hr: ["Rezultati treninga", "Najbolji krug", "Trening za ulazak u Q2"],
    en: ["Practice results", "Best lap", "Practice for Q2 entry"],
    de: ["Trainingsergebnisse", "Beste Runde", "Training für den Q2-Einzug"],
  };
  const [practiceTitle, bestLap, timedPractice] = practiceLabels[language] || practiceLabels.hr;
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" });
  const numberFormat = new Intl.NumberFormat(language);
  const snapshot = "https://raw.githubusercontent.com/ptripar-eng/okretaji/main/race-results.json";
  const loaded = new WeakMap();
  const practicePanels = new WeakMap();

  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  function render(panel, race) {
    const previous = loaded.get(panel);
    if (!race?.rows?.length || race.date < (previous?.date || "")) return;

    const signature = JSON.stringify(race);
    if (signature === previous?.signature) return;

    panel.querySelector(".race-result-name").textContent = `${race.name} · ${dateFormat.format(new Date(race.date))}`;
    const details = panel.querySelector("details");
    const podium = panel.querySelector("ol");
    podium.replaceChildren(...race.rows.slice(0, 3).map(row => element("li", row.driver)));

    details.querySelector(".race-result-table").replaceChildren(
      resultTable(race.rows, classification, points, row => numberFormat.format(row.points))
    );
    podium.hidden = false;
    details.hidden = false;
    loaded.set(panel, { date: race.date, signature });
    panel.dataset.resultDate = race.date;
    panel.dispatchEvent(new Event("race-result-updated"));
  }

  function resultTable(rows, title, lastColumn, lastValue) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", title);
    const headings = table.createTHead().insertRow();
    for (const label of ["#", driver, team, lastColumn]) {
      const heading = element("th", label);
      heading.scope = "col";
      headings.append(heading);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const line = body.insertRow();
      for (const value of [row.position, row.driver, row.team, lastValue(row)]) {
        line.insertCell().textContent = value;
      }
    }
    return table;
  }

  function renderPractice(panel, weekend) {
    if (!weekend?.sessions?.length) return;
    const previous = practicePanels.get(panel);
    const latest = weekend.sessions[0].start;
    const signature = JSON.stringify(weekend);
    if (latest < (previous?.latest || "") || signature === previous?.signature) return;

    const block = previous?.block || document.createElement("div");
    block.className = "race-result-practice";
    const openSessions = new Set([...block.querySelectorAll("details[open]")].map(item => item.dataset.start));
    const title = element("p", weekend.name);
    const sessions = weekend.sessions.map(session => {
      const name = session.code === "PR" ? timedPractice : session.code;
      const label = `${name} · ${dateFormat.format(new Date(session.start))}`;
      const details = document.createElement("details");
      details.dataset.start = session.start;
      details.open = openSessions.has(session.start);
      const wrapper = document.createElement("div");
      wrapper.className = "race-result-table";
      wrapper.append(resultTable(session.rows, label, bestLap, row => row.time || "—"));
      details.append(element("summary", `${label} · ${session.rows[0].driver} (${session.rows[0].time})`), wrapper);
      return details;
    });
    const heading = element("p", "");
    heading.append(element("strong", practiceTitle));
    block.replaceChildren(heading, title, ...sessions);
    if (!previous) panel.append(block);
    practicePanels.set(panel, { latest, signature, block });
  }

  async function refresh() {
    for (const url of [snapshot, "/race-results.json"]) {
      try {
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
        if (!response.ok) continue;
        const results = await response.json();
        for (const panel of panels) {
          const series = panel.dataset.raceResults;
          render(panel, results[series]);
          renderPractice(panel, results[`${series}-practice`]);
        }
        if (panels.every(panel => loaded.has(panel) && practicePanels.has(panel))) return;
      } catch {
        // Try the snapshot bundled with the site if the latest file is unreachable.
      }
    }
    for (const panel of panels) {
      if (!loaded.has(panel)) panel.querySelector(".race-result-name").textContent = unavailable;
    }
  }

  refresh();
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
})();
