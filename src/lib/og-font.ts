import fs from "node:fs";
import path from "node:path";

let cachedFont: ArrayBuffer | null = null;

export function getOgKoreanFont(): ArrayBuffer | null {
  if (cachedFont) return cachedFont;
  const fontPath = path.join(process.cwd(), "assets", "og", "IBMPlexSansKR-Bold.ttf");
  if (!fs.existsSync(fontPath)) return null;
  const buf = fs.readFileSync(fontPath);
  cachedFont = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return cachedFont;
}
