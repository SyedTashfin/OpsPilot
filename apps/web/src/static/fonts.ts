import { readFileSync } from "node:fs";

export const fontAssets = [
  "barlow-condensed-500.woff2",
  "barlow-condensed-600.woff2",
  "barlow-condensed-700.woff2",
  "instrument-sans-400.woff2",
  "LICENSE-Barlow-Condensed.txt",
  "LICENSE-Instrument-Sans.txt",
] as const;

export function readFontAsset(name: string): Buffer | undefined {
  if (!fontAssets.some((asset) => asset === name)) return undefined;
  return readFileSync(new URL("../../assets/fonts/" + name, import.meta.url));
}
