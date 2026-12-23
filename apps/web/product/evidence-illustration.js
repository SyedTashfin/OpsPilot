// A local visual explanation of the recorded workflow, not an execution of it.
(() => {
  const root = document.querySelector("[data-evidence-illustration]");
  if (!root) return;
  const stage = root.querySelector("[data-schematic]");
  const svg = root.querySelector("[data-wire-layer]");
  const feeds = [...root.querySelectorAll("[data-feed]")];
  const examples = [...root.querySelectorAll("[data-example]")];
  const replay = root.querySelector("[data-replay-flow]");
  if (!stage || !svg || !replay || feeds.length !== 4 || examples.length !== 4) return;
  const svgNS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compact = window.matchMedia("(max-width: 760px)");
  let selected = "logs";
  let wires = new Map();
  let pending = [];
  let frame = 0;
  let layoutKey = "";
  function create(tag, attrs) {
    const el = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
    return el;
  }
  function cancelMotion() {
    for (const timer of pending) clearTimeout(timer);
    pending = [];
    svg.querySelectorAll(".diagram-pulse").forEach((pulse) => pulse.remove());
  }
  function activeWires() {
    for (const [name, paths] of wires) {
      for (const path of paths)
        path.classList.toggle("is-active", name === selected || name === "report");
    }
  }
  function draw() {
    frame = 0;
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height || getComputedStyle(stage).display !== "grid") return;
    const rel = (el) => {
      const p = el.getBoundingClientRect();
      return {
        x: p.x - box.x,
        y: p.y - box.y,
        x2: p.right - box.x,
        y2: p.bottom - box.y,
        cx: p.x + p.width / 2 - box.x,
        cy: p.y + p.height / 2 - box.y,
      };
    };
    const incident = rel(root.querySelector("[data-incident-anchor]"));
    const model = rel(root.querySelector("[data-model-anchor]"));
    const modelNode = rel(root.querySelector("[data-model]"));
    const report = rel(root.querySelector("[data-report-anchor]"));
    const boxes = feeds.map(rel);
    const key = JSON.stringify([
      box.width,
      box.height,
      compact.matches,
      incident,
      model,
      modelNode,
      report,
      ...boxes,
    ]);
    if (layoutKey === key) return;
    layoutKey = key;
    cancelMotion();
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    svg.replaceChildren();
    wires = new Map();
    const curve = (x1, y1, x2, y2) => {
      const mid = (x1 + x2) / 2;
      return `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
    };
    const line = (d) => {
      const p = create("path", { d, class: "diagram-wire" });
      svg.append(p);
      return p;
    };
    feeds.forEach((feed, index) => {
      const b = boxes[index];
      let incoming;
      if (compact.matches) {
        const rail = b.x - 6;
        incoming = `M ${incident.cx} ${incident.y2} C ${incident.cx} ${incident.y2 + 11}, ${rail} ${incident.y2 + 7}, ${rail} ${incident.y2 + 19} L ${rail} ${b.cy} L ${b.x} ${b.cy}`;
      } else incoming = curve(incident.x2, incident.cy, b.x, b.cy);
      wires.set(feed.dataset.feed, [line(incoming), line(curve(b.x2, b.cy, model.x, model.cy))]);
    });
    wires.set("report", [
      line(
        compact.matches
          ? `M ${modelNode.cx} ${modelNode.y2} L ${report.cx} ${report.y}`
          : curve(model.x2, model.cy, report.x, report.cy),
      ),
    ]);
    activeWires();
  }
  function scheduleDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function later(fn, delay) {
    pending.push(setTimeout(fn, delay));
  }
  function pulse(path, duration) {
    if (!path || reduce.matches || !path.isConnected) return;
    const dot = create("circle", { r: 3.5, class: "diagram-pulse" });
    const motion = create("animateMotion", {
      path: path.getAttribute("d"),
      dur: `${duration}ms`,
      begin: "indefinite",
      fill: "remove",
      repeatCount: 1,
    });
    dot.append(motion);
    svg.append(dot);
    if (typeof motion.beginElement !== "function") {
      dot.remove();
      return;
    }
    motion.addEventListener("endEvent", () => dot.remove(), { once: true });
    motion.beginElement();
    later(() => dot.remove(), duration + 180);
  }
  function play(only) {
    cancelMotion();
    if (reduce.matches || !wires.size) return;
    const keys = only ? [only] : feeds.map((feed) => feed.dataset.feed);
    keys.forEach((key, index) => {
      const paths = wires.get(key);
      later(() => pulse(paths?.[0], 680), index * 120);
      later(() => pulse(paths?.[1], 840), 780 + index * 120);
    });
    later(() => pulse(wires.get("report")?.[0], 900), 1690 + (keys.length - 1) * 120);
  }
  function select(key, animate) {
    selected = key;
    for (const feed of feeds) feed.setAttribute("aria-pressed", String(feed.dataset.feed === key));
    for (const example of examples) example.hidden = example.dataset.example !== key;
    activeWires();
    if (animate) play(key);
  }
  for (const feed of feeds) feed.addEventListener("click", () => select(feed.dataset.feed, true));
  replay.addEventListener("click", () => play());
  replay.hidden = reduce.matches;
  reduce.addEventListener("change", () => {
    replay.hidden = reduce.matches;
    if (reduce.matches) cancelMotion();
  });
  compact.addEventListener("change", scheduleDraw);
  select(selected, false);
  draw();
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleDraw).observe(stage);
  else addEventListener("resize", scheduleDraw);
  document.fonts?.ready.then(scheduleDraw);
  if (typeof IntersectionObserver === "function") {
    const visible = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          visible.disconnect();
          later(() => play(), 180);
        }
      },
      { threshold: 0.35 },
    );
    visible.observe(stage);
  } else play();
})();
