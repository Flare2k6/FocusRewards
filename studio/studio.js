(() => {
  const slider = document.getElementById("wipe");
  const stage = document.getElementById("compare-stage");
  function updateDivider() {
    stage.style.setProperty("--wipe", slider.value + "%");
    slider.setAttribute("aria-valuetext", slider.value + " percent original");
  }
  slider.addEventListener("input", updateDivider);
  updateDivider();

  let lastContent = "";
  let busy = false;
  const status = document.getElementById("feed-status");
  const embedded = document.getElementById("saved-build-notes");
  function display(report) {
    const items = report.entries.map(entry => {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      const body = document.createElement("p");
      title.textContent = entry.title;
      body.textContent = entry.detail;
      li.append(title, body);
      return li;
    });
    document.getElementById("entries").replaceChildren(...items);
  }
  if (embedded) display(JSON.parse(embedded.textContent));
  async function check() {
    if (document.hidden || busy) return;
    busy = true;
    try {
      const response = await fetch("experiments.json", { cache: "no-store", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error("Unavailable");
      const content = await response.text();
      if (content !== lastContent) {
        display(JSON.parse(content));
        lastContent = content;
      }
      status.textContent = "Watching for new build notes";
    } catch {
      status.textContent = "Updates paused · retrying";
    } finally {
      busy = false;
    }
  }
  if (!embedded && /^https?:$/.test(location.protocol)) {
    check();
    setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
  }
})();
