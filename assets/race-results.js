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
  const dateFormat = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" });
  const numberFormat = new Intl.NumberFormat(language);
  const snapshot = "https://raw.githubusercontent.com/ptripar-eng/okretaji/main/race-results.json";
  const loaded = new WeakMap();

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

    const table = document.createElement("table");
    table.setAttribute("aria-label", classification);
    const headings = table.createTHead().insertRow();
    for (const label of ["#", driver, team, points]) {
      const heading = element("th", label);
      heading.scope = "col";
      headings.append(heading);
    }
    const body = table.createTBody();
    for (const row of race.rows) {
      const line = body.insertRow();
      for (const value of [row.position, row.driver, row.team, numberFormat.format(row.points)]) {
        line.insertCell().textContent = value;
      }
    }
    details.querySelector(".race-result-table").replaceChildren(table);
    podium.hidden = false;
    details.hidden = false;
    loaded.set(panel, { date: race.date, signature });
  }

  async function refresh() {
    for (const url of [snapshot, "/race-results.json"]) {
      try {
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
        if (!response.ok) continue;
        const results = await response.json();
        for (const panel of panels) render(panel, results[panel.dataset.raceResults]);
        if (panels.every(panel => results[panel.dataset.raceResults]?.rows?.length)) return;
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
