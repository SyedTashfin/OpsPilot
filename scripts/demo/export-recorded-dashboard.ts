import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createDashboardHtml } from "../../apps/web/src/dashboard.js";
import { clientScript } from "../../apps/web/src/static/app.js";
import { fontAssets, readFontAsset } from "../../apps/web/src/static/fonts.js";
import { dashboardStyles } from "../../apps/web/src/static/styles.js";
import { renderRecordedLatencyFigure } from "./product-latency-figure.js";

// Exact approved public synthetic artifact; fail rather than silently exporting a
// different run. Updates require reviewing the new record and its provenance.
const FIXTURE_SHA256 = "8eed76c9cf6f33aafe3083cae2dc471a8287f4f7c6cb50602f5b7bc3ab4a142d";
const fixturePath = new URL(
  "../../docs/assets/demo/opspilot-recorded-run-2026-12-23.json",
  import.meta.url,
);

async function main(): Promise<void> {
  const target = process.argv[2];
  if (!target || process.argv.length !== 3) {
    throw new Error("usage: pnpm demo:export <empty-output-directory>");
  }
  const fixture = await readFile(fixturePath);
  const sha256 = createHash("sha256").update(fixture).digest("hex");
  if (sha256 !== FIXTURE_SHA256) throw new Error("Recorded evidence hash mismatch.");

  const out = resolve(target);
  await mkdir(out, { recursive: true });
  if ((await readdir(out)).length !== 0) {
    throw new Error("Output directory must be empty; export never overwrites existing files.");
  }
  await mkdir(join(out, "assets", "fonts"), { recursive: true });
  await mkdir(join(out, "product"));
  // The product front door is separate from the existing read-only root app.
  const productTemplate = await readFile(
    new URL("../../apps/web/product/index.html", import.meta.url),
    "utf8",
  );
  const productHtml = renderRecordedLatencyFigure(
    productTemplate,
    JSON.parse(fixture.toString("utf8")),
  );
  await writeFile(join(out, "product", "index.html"), productHtml);
  await writeFile(
    join(out, "product", "product.css"),
    await readFile(new URL("../../apps/web/product/product.css", import.meta.url)),
  );
  for (const name of fontAssets) {
    const bytes = readFontAsset(name);
    if (!bytes) throw new Error("Missing font asset: " + name);
    await writeFile(join(out, "assets", "fonts", name), bytes);
  }
  await Promise.all([
    writeFile(join(out, "index.html"), createDashboardHtml({ mode: "recorded" })),
    writeFile(join(out, "assets", "styles.css"), dashboardStyles),
    writeFile(join(out, "assets", "app.js"), clientScript),
    writeFile(join(out, "investigation.json"), fixture),
    writeFile(join(out, ".nojekyll"), ""),
  ]);
  console.log(`Recorded dashboard exported: ${out} (source ${sha256})`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
