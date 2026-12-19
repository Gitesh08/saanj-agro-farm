// Only matters for builds made on Windows (on Linux this copies 0 files, which is fine).
// There, Next 16's static export writes per-segment prefetch files into folders
// (gallery/__next.gallery/__PAGE__.txt) because it only turns "/" into ".", not "\".
// The client router asks for the flat name (gallery/__next.gallery.__PAGE__.txt), so
// every prefetch would 404. Copy each nested file to the flat name.
import { readdirSync, copyFileSync } from "node:fs";
import { join, sep } from "node:path";

const OUT = "out";
let copied = 0;

for (const entry of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".txt")) continue;
  const rel = join(entry.parentPath, entry.name).slice(OUT.length + 1).split(sep);
  if (rel[0] === "_next") continue;
  const at = rel.findIndex((part) => part.startsWith("__next."));
  if (at === -1 || at === rel.length - 1) continue;
  const flat = rel.slice(at).join(".");
  copyFileSync(join(OUT, ...rel), join(OUT, ...rel.slice(0, at), flat));
  copied++;
}

console.log(`Segment prefetch: ${copied} files copied to flat names.`);
