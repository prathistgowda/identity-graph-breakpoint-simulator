import { PRESETS, simulate, buildReport } from "./engine.js";

const form = document.querySelector("#controls");
const presetButtons = document.querySelector("#presetButtons");
const presetDescription = document.querySelector("#presetDescription");
let latestResult = null;

const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[ch]);

function readConfig() {
  const data = new FormData(form);
  const config = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") config[el.name] = el.checked;
    else if (el.type === "number") config[el.name] = Number(data.get(el.name));
    else config[el.name] = data.get(el.name);
  }
  return config;
}
function writeConfig(config) {
  for (const el of form.elements) {
    if (!el.name || !(el.name in config)) continue;
    if (el.type === "checkbox") el.checked = Boolean(config[el.name]);
    else el.value = config[el.name];
  }
}

function renderGraph(result) {
  const { nodes, edges } = result.graph;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const edgeSvg = edges.map((e) => {
    const a = byId[e.from], b = byId[e.to];
    if (!a || !b) return "";
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge ${esc(e.status)}"><title>${esc(e.label)}</title></line>`;
  }).join("");
  const nodeSvg = nodes.map((n) => `
    <g class="gnode ${n.person === "Maya" ? "maya" : "other"}">
      <circle cx="${n.x}" cy="${n.y}" r="34"></circle>
      <text x="${n.x}" y="${n.y - 2}">${esc(n.label.split(" · ")[0])}</text>
      <text x="${n.x}" y="${n.y + 14}" class="sub">${esc(n.label.split(" · ")[1] || "")}</text>
      <title>${esc(n.label)} — ${esc(n.namespace)} — ${esc(n.person)}</title>
    </g>`).join("");
  document.querySelector("#graph").innerHTML =
    `<svg viewBox="0 0 660 440" role="img" aria-label="Identity graph visualization">${edgeSvg}${nodeSvg}</svg>`;
  document.querySelector("#edgeLegend").innerHTML = edges.map((e) =>
    `<span class="edge-chip ${esc(e.status)}">${esc(byId[e.from]?.label || e.from)} ↔ ${esc(byId[e.to]?.label || e.to)}: ${esc(e.label)}</span>`).join("");
}

function render() {
  const result = simulate(readConfig());
  latestResult = result;
  const m = result.metrics;
  document.querySelector("#score").textContent = result.readinessScore;
  document.querySelector("#verdict").textContent = result.verdict;
  document.querySelector("#scoreBar").style.width = `${result.readinessScore}%`;
  renderGraph(result);

  const metrics = [
    ["True persons", m.truePersons],
    ["Maya profiles", m.mayaProfileCount],
    ["Duplicate profiles", m.duplicateProfiles],
    ["Wrong merge", m.wrongMerge ? "YES" : "No"],
    ["AJO qualifications", m.ajoQualifications],
    ["Duplicate / wrong sends", m.duplicateSends],
    ["Suppression misses", m.suppressionMisses],
    ["Cap multiplier", `${m.capMultiplier}×`],
    ["Effective cap", m.effectiveCap],
    ["CJA reported persons", m.cjaReportedPersons],
    ["CJA inflation", `${m.cjaInflation}×`],
    ["Stale winner", m.staleWinner ? "YES" : "No"],
  ];
  document.querySelector("#metrics").innerHTML = metrics.map(([label, value]) =>
    `<article class="metric"><span>${esc(label)}</span><strong>${esc(value)}</strong></article>`).join("");

  document.querySelector("#fragmentsBefore").innerHTML = result.fragmentsBefore.map((f) =>
    `<article class="fragment"><b>${esc(f.label)}</b><span>${esc(f.namespace)} · ${esc(f.person)}</span></article>`).join("");
  document.querySelector("#fragmentsAfter").innerHTML = result.fragmentsAfter.map((f) =>
    `<article class="fragment ${esc(f.status)}"><b>${esc(f.cluster)} <em>${esc(f.status)}</em></b><span>${esc(f.identities.join(" + "))}</span><span>Persons: ${esc(f.persons.join(", "))}</span></article>`).join("");

  document.querySelector("#findings").innerHTML = result.findings.length
    ? result.findings.map((f) => `<article class="finding ${esc(f.severity)}">
        <h3><span class="badge">${esc(f.severity)}</span>${esc(f.title)}</h3>
        <p class="area">${esc(f.area)}</p><p>${esc(f.detail)}</p>
        <p><strong>Fix:</strong> ${esc(f.recommendation)}</p></article>`).join("")
    : `<p class="empty">No material findings in this synthetic scenario. Keep the evidence record with the identity design.</p>`;

  document.querySelector("#timeline").innerHTML = result.timeline.map((t) =>
    `<li class="${esc(t.status)}"><time>${esc(t.time)}</time><span class="where">${esc(t.area)}</span>
     <div><strong>${esc(t.title)}</strong><p>${esc(t.detail)}</p></div></li>`).join("");

  document.querySelector("#evidence").innerHTML = result.evidence.map((row) =>
    `<tr><td><strong>${esc(row.method)}</strong></td><td>${esc(row.proves)}</td><td>${esc(row.misses)}</td>
     <td class="status ${esc(row.status)}">${esc(row.status)}</td></tr>`).join("");
}

for (const [key, preset] of Object.entries(PRESETS)) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = preset.label;
  button.dataset.preset = key;
  button.addEventListener("click", () => {
    presetDescription.textContent = preset.description;
    writeConfig(preset.config);
    document.querySelectorAll("[data-preset]").forEach((el) => el.classList.toggle("active", el === button));
    render();
  });
  presetButtons.append(button);
}

form.addEventListener("input", () => {
  presetDescription.textContent = "Custom scenario — change one identity condition at a time and watch clusters, sends, caps, and CJA counts move.";
  document.querySelectorAll("[data-preset]").forEach((el) => el.classList.remove("active"));
  render();
});

document.querySelector("#copyReport").addEventListener("click", async () => {
  const status = document.querySelector("#copyStatus");
  try {
    await navigator.clipboard.writeText(buildReport(latestResult));
    status.textContent = "Evidence report copied.";
  } catch {
    status.textContent = "Clipboard unavailable — use Download JSON instead.";
  }
});
document.querySelector("#downloadJson").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(latestResult, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "identity-graph-breakpoint-simulation.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

// Start on the signature scenario.
const start = PRESETS.threeProfiles;
presetDescription.textContent = start.description;
writeConfig(start.config);
document.querySelector('[data-preset="threeProfiles"]')?.classList.add("active");
render();
