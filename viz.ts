import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chainToString } from "./chain.ts";
import { parseFragments } from "./fragments.ts";
import { buildGraph, parseEdges, type Graph } from "./graph.ts";
import { DEFAULT_STRATEGY, strategies } from "./strategies.ts";

const LIBRARY = new URL("./node_modules/cytoscape/dist/cytoscape.min.js", import.meta.url);
const SMALL_GRAPH = 12;

export type VizNode = { data: { id: string; label: string } };
export type VizEdge = {
  data: { id: string; source: string; target: string; label: string; step: number };
};

export function toElements(
  fragments: string[], path: number[],
): { nodes: VizNode[]; edges: VizEdge[] } {
  const codes = new Set<string>();

  const edges = fragments.map((fragment, id) => {
    const source = fragment.slice(0, 2);
    const target = fragment.slice(-2);
    codes.add(source);
    codes.add(target);

    const pathIndex = path.indexOf(id);
    return {
      data: { id: `f${id}`, source, target, label: fragment, step: pathIndex === -1 ? 0 : pathIndex + 1 },
    };
  });

  const nodes = [...codes].map((code) => ({ data: { id: code, label: code } }));
  return { nodes, edges };
}

// The same code always gets the same colour, so a joint is easy to see.
function codeColor(code: string): string {
  return `hsl(${(Number(code) * 137) % 360} 70% 82%)`;
}

// One fragment as a puzzle piece: the tab at the bottom fits the notch of the next one.
export function toPiece({ data }: VizEdge): string {
  const { id, source, target, label, step } = data;

  return `<li><span>${step || ""}</span><button data-id="${id}" class="${step ? "used" : "spare"}" aria-label="${label}">
<svg width="160" height="50" viewBox="0 0 160 50">
<path d="M0 0H72A10 10 0 1 0 88 0H160V50H88A10 10 0 1 1 72 50H0Z"/>
<rect x="14" y="21" width="36" height="24" rx="4" fill="${codeColor(source)}"/>
<rect x="110" y="21" width="36" height="24" rx="4" fill="${codeColor(target)}"/>
<text x="32" y="39">${source}</text><text x="80" y="39">${label.slice(2, -2)}</text><text x="128" y="39">${target}</text>
</svg></button></li>`;
}

// What buildGraph returns, one row per code: inDeg, outDeg and adj.
export function toRows(graph: Graph, edges: VizEdge[]): string {
  const rows: string[] = [];

  for (const [i, ids] of graph.adj.entries()) {
    if (graph.inDeg[i] === 0 && graph.outDeg[i] === 0) continue;

    const code = String(i).padStart(2, "0");
    const exits = ids.map((id) => {
      const { step, label } = edges[id].data;
      return `<button data-id="f${id}" class="${step ? "used" : "spare"}">#${id} ${label}</button>`;
    });

    rows.push(`<tr data-code="${code}"><th><button>${code}</button></th><td>${graph.inDeg[i]}</td><td>${graph.outDeg[i]}</td><td>${exits.join("")}</td></tr>`);
  }

  return rows.join("\n");
}

// One page with the library and the data inside, so it opens without internet.
export function toHtml(
  elements: { nodes: VizNode[]; edges: VizEdge[] }, graph: Graph, answer: string, library: string,
): string {
  const chain = elements.edges
    .filter((edge) => edge.data.step > 0)
    .sort((a, b) => a.data.step - b.data.step);
  const spare = elements.edges.filter((edge) => edge.data.step === 0);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Digit puzzle graph</title>
<style>
  body { margin: 24px auto; width: 1100px; border: 1px solid #ddd; font: 15px sans-serif; color: #222; background: #fff; }
  header { padding: 12px 16px; border-bottom: 1px solid #ddd; }
  header p { margin: 0 0 8px; }
  #answer { font-family: monospace; overflow-wrap: anywhere; }
  main { height: 700px; display: flex; }
  #graph { flex: 1; min-width: 0; }
  #table { flex: none; width: 250px; overflow-y: auto; padding: 12px 16px 28px; box-sizing: border-box; border-right: 1px solid #ddd; }
  #table h2 { font-size: 15px; margin: 0 0 12px; }
  #table table { border-collapse: collapse; width: 100%; font: 14px monospace; }
  #table th, #table td { padding: 4px 6px 4px 0; text-align: left; vertical-align: top; border-bottom: 1px solid #eee; }
  #table button { all: unset; cursor: pointer; display: block; }
  #table button:focus-visible { outline: 2px solid #1c5fd4; }
  #table .used { color: #a33200; }
  #table .spare { color: #666; }
  #table tr.picked { background: #dbe8ff; }
  #table button.picked { color: #1c5fd4; font-weight: bold; }
  aside { flex: none; width: 230px; overflow-y: auto; padding: 12px 16px 28px; box-sizing: border-box; border-left: 1px solid #ddd; }
  aside h2 { font-size: 15px; margin: 0 0 12px; }
  aside ul { list-style: none; margin: 0 0 32px; padding: 0; }
  aside li { display: flex; align-items: center; height: 50px; }
  aside li span { width: 28px; color: #a33200; }
  #spare li { margin-bottom: 24px; }
  aside button { all: unset; cursor: pointer; height: 50px; }
  aside svg { display: block; overflow: visible; }
  aside path { fill: #fff4ec; stroke: #d9480f; stroke-width: 1.5; }
  aside .spare path { fill: #f4f4f4; stroke: #999; }
  aside .picked path, aside button:focus-visible path { stroke: #1c5fd4; stroke-width: 3; }
  aside .picked path { fill: #dbe8ff; }
  aside text { font: 17px monospace; text-anchor: middle; fill: #222; }
</style>
</head>
<body>
<header>
  <p>Codes: ${elements.nodes.length}, fragments: ${elements.edges.length}, in the chain: ${chain.length}</p>
  <p id="answer">${answer}</p>
  <label><input type="checkbox" id="only"> Only the chain</label>
</header>
<main>
  <section id="table">
    <h2>buildGraph</h2>
    <table>
      <thead><tr><th>code</th><th>in</th><th>out</th><th>adj</th></tr></thead>
      <tbody>
${toRows(graph, elements.edges)}
      </tbody>
    </table>
  </section>
  <div id="graph"></div>
  <aside>
    <h2>Chain (${chain.length})</h2>
    <ul>${chain.map(toPiece).join("\n")}</ul>
    <div id="spare">
      <h2>Not used (${spare.length})</h2>
      <ul>${spare.map(toPiece).join("\n")}</ul>
    </div>
  </aside>
</main>
<script>${library}</script>
<script>
  const cy = cytoscape({
    container: document.getElementById("graph"),
    elements: ${JSON.stringify(elements)},
    // a circle is easier to read, but only for a small graph
    layout: ${elements.nodes.length <= SMALL_GRAPH
      ? `{ name: "circle", fit: false, radius: 150 }`
      : `{ name: "cose", animate: false, nodeRepulsion: () => 20000, idealEdgeLength: () => 45 }`},
    style: [
      { selector: "node", style: {
        label: "data(label)", "text-valign": "center", "text-halign": "center",
        width: 44, height: 44, "font-size": 20,
        "background-color": "#e8eef7", "border-width": 1, "border-color": "#4a6fa5" } },
      { selector: "edge", style: {
        "curve-style": "bezier", "control-point-step-size": 90, "loop-direction": "90deg", "target-arrow-shape": "triangle",
        "line-color": "#bbb", "target-arrow-color": "#bbb", width: 1.5,
        label: "data(label)", "font-size": 14, color: "#777",
        "text-background-color": "#fff", "text-background-opacity": 1 } },
      { selector: "edge[step > 0]", style: {
        "line-color": "#d9480f", "target-arrow-color": "#d9480f", width: 3, color: "#a33200",
        label: (edge) => edge.data("step") + ": " + edge.data("label") } },
      { selector: "edge.picked", style: {
        "line-color": "#1c5fd4", "target-arrow-color": "#1c5fd4", color: "#1c5fd4", width: 6, "z-index": 10 } },
      { selector: "node.picked", style: {
        "background-color": "#dbe8ff", "border-color": "#1c5fd4", "border-width": 4 } },
      { selector: ".hidden", style: { display: "none" } },
    ],
  });

  const chain = cy.edges("[step > 0]");
  const rest = cy.elements().difference(chain.union(chain.connectedNodes()));

  document.getElementById("only").addEventListener("change", (event) => {
    rest.toggleClass("hidden", event.target.checked);
    document.getElementById("spare").hidden = event.target.checked;
  });

  // a fragment is the same thing in three places: arrow, piece and adj entry
  function clear() {
    cy.elements().removeClass("picked");
    for (const item of document.querySelectorAll(".picked")) item.classList.remove("picked");
  }

  function pick(id) {
    clear();
    cy.getElementById(id).addClass("picked");
    for (const button of document.querySelectorAll('[data-id="' + id + '"]')) {
      button.classList.add("picked");
      button.scrollIntoView({ block: "nearest" });
    }
  }

  // a code: its circle, its table row and all its exits
  function pickCode(code) {
    clear();
    cy.getElementById(code).addClass("picked").outgoers("edge").addClass("picked");
    const row = document.querySelector('[data-code="' + code + '"]');
    row.classList.add("picked");
    row.scrollIntoView({ block: "nearest" });
  }

  for (const button of document.querySelectorAll("[data-id]")) {
    button.addEventListener("click", () => pick(button.dataset.id));
  }
  for (const row of document.querySelectorAll("[data-code]")) {
    row.querySelector("th button").addEventListener("click", () => pickCode(row.dataset.code));
  }
  cy.on("tap", "edge", (event) => pick(event.target.id()));
  cy.on("tap", "node", (event) => pickCode(event.target.id()));
</script>
</body>
</html>
`;
}

function main(): void {
  const [file, output = "graph.html"] = process.argv.slice(2);

  if (!file) {
    console.error("Usage: node viz.ts <file.txt> [graph.html]");
    process.exit(1);
  }

  let text: string;

  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`Cannot read file: ${file}`);
    process.exit(1);
  }

  let library: string;

  try {
    library = readFileSync(LIBRARY, "utf8");
  } catch {
    console.error("Cytoscape.js is not installed. Run: npm install");
    process.exit(1);
  }

  const { fragments } = parseFragments(text);

  if (fragments.length === 0) {
    console.error("No valid fragments in file");
    process.exit(1);
  }

  const strategy = strategies.get(DEFAULT_STRATEGY)!;
  const edges = parseEdges(fragments);
  const { path } = strategy(edges);
  const answer = chainToString(fragments, path);

  writeFileSync(output, toHtml(toElements(fragments, path), buildGraph(edges), answer, library));
  console.error(`Saved ${output}: ${fragments.length} fragments, ${path.length} in the chain`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
