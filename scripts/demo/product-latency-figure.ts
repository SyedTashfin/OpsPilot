// Build a small, deterministic, vector-only figure from the already pinned
// recorded fixture. No interpolation: every dot represents one log event.
interface RecordedFixture {
  toolCalls: {
    toolName: string;
    output: unknown[];
  }[];
}

interface Point {
  timestamp: string;
  latencyMs: number;
}

interface PlotGeometry {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  radius: number;
}

const layout: Record<"wide" | "compact", PlotGeometry> = {
  wide: { width: 640, height: 254, left: 50, right: 620, top: 26, bottom: 214, radius: 5.2 },
  compact: { width: 282, height: 199, left: 37, right: 269, top: 23, bottom: 164, radius: 3.6 },
};

function utc(timestamp: string): string {
  return timestamp.slice(11, 19);
}

export function renderRecordedLatencyFigure(html: string, fixture: RecordedFixture): string {
  const logs = fixture.toolCalls.find((call) => call.toolName === "query_logs")?.output;
  const deployments = fixture.toolCalls.find((call) => call.toolName === "get_deployments")?.output;
  if (!logs || logs.length !== 12 || !deployments || deployments.length !== 1) {
    throw new Error("Recorded product figure requires 12 logs and one deployment.");
  }
  const data = logs
    .map((raw) => {
      const event = raw as { timestamp?: unknown; attributes?: { latencyMs?: unknown } };
      const ms = event.attributes?.latencyMs;
      if (
        typeof event.timestamp !== "string" ||
        !Number.isFinite(Date.parse(event.timestamp)) ||
        typeof ms !== "number" ||
        !Number.isFinite(ms) ||
        ms < 0
      ) {
        throw new Error("Invalid recorded log latency.");
      }
      return { timestamp: new Date(event.timestamp).toISOString(), latencyMs: ms };
    })
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const release = deployments[0] as { deployedAt?: unknown };
  if (typeof release.deployedAt !== "string" || !Number.isFinite(Date.parse(release.deployedAt))) {
    throw new Error("Invalid recorded deployment time.");
  }
  const deployedAt = new Date(release.deployedAt).toISOString();
  const start = Date.parse(deployedAt);
  const last = Date.parse(data[data.length - 1].timestamp);
  if (start >= Date.parse(data[0].timestamp) || last <= start) {
    throw new Error("Recorded figure narrative requires all logs after the deployment.");
  }
  const maxY = Math.ceil(Math.max(...data.map((point) => point.latencyMs)) / 1000) * 1000;
  const high = data.find((point) => point.latencyMs > 1000);
  if (!high || maxY === 0)
    throw new Error("Recorded figure is missing the high-latency observation.");
  const render = (variant: "wide" | "compact") => {
    const g = layout[variant];
    const x = (time: number) => g.left + ((time - start) / (last - start)) * (g.right - g.left);
    const y = (value: number) => g.bottom - (value / maxY) * (g.bottom - g.top);
    const grid = [maxY, maxY / 2, 0]
      .map(
        (value) =>
          `<line class="chart-grid" x1="${g.left}" x2="${g.right}" y1="${y(value)}" y2="${y(value)}" vector-effect="non-scaling-stroke"/><text class="chart-axis" x="${g.left - 9}" y="${y(value) + 4}" text-anchor="end">${value.toLocaleString("en-US")}</text>`,
      )
      .join("");
    const middle = Math.floor((start + last) / 2 / 60000) * 60000;
    const tickValues = [start, middle, last];
    const ticks = tickValues
      .map((value, i) => {
        const label = utc(new Date(value).toISOString()).replace(/:00$/, "");
        return `<text class="chart-axis" x="${x(value).toFixed(3)}" y="${g.bottom + 22}" text-anchor="${["start", "middle", "end"][i]}">${label}</text>`;
      })
      .join("");
    const dots = data
      .map(
        (point: Point) =>
          `<circle class="chart-observation" data-timestamp="${point.timestamp}" data-latency-ms="${point.latencyMs}" cx="${x(Date.parse(point.timestamp)).toFixed(3)}" cy="${y(point.latencyMs).toFixed(3)}" r="${g.radius}"><title>${utc(point.timestamp)} UTC · ${point.latencyMs} ms</title></circle>`,
      )
      .join("");
    const marker = `<line class="chart-deployment" data-deployed-at="${deployedAt}" x1="${g.left}" x2="${g.left}" y1="${g.top}" y2="${g.bottom}" vector-effect="non-scaling-stroke"/><rect class="chart-marker" x="${g.left - 4}" y="${g.top - 5}" width="8" height="8"/><text class="chart-axis chart-release-label" x="${g.left + 10}" y="${g.top - 6}">Release</text>`;
    const id = `recorded-latency-${variant}`;
    const desc = `The deployment occurred at ${utc(deployedAt)} UTC. All twelve individual logged observations follow it: ${data.map((point) => `${utc(point.timestamp)}, ${point.latencyMs} milliseconds`).join("; ")}. These are individual samples, not a p95 series or proof of cause.`;
    return `<svg class="latency-chart latency-chart--${variant}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">Recorded individual log event latencies, milliseconds</title><desc id="${id}-desc">${desc}</desc>${grid}${marker}${dots}${ticks}</svg>`;
  };
  const replaceOnce = (content: string, token: string, replacement: string): string => {
    if (content.split(token).length !== 2)
      throw new Error(`Missing or duplicate product figure marker: ${token}`);
    return content.replace(token, () => replacement);
  };
  let result = replaceOnce(html, "<!-- RECORDED_LATENCY_WIDE -->", render("wide"));
  result = replaceOnce(result, "<!-- RECORDED_LATENCY_COMPACT -->", render("compact"));
  result = replaceOnce(
    result,
    "<!-- FIRST_HIGH_LATENCY -->",
    high.latencyMs.toLocaleString("en-US"),
  );
  result = replaceOnce(result, "<!-- FIRST_HIGH_TIME -->", utc(high.timestamp));
  return result;
}
