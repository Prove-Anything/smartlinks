#!/usr/bin/env node
// Runs before every pack/publish (package.json "prepack"): each bin command in package.json is rewritten with
// LF line endings. npm packs files as they are on disk, and a Windows checkout can have CRLF; a CRLF shebang
// ("#!/usr/bin/env node\r") makes the command fail on Linux with "/usr/bin/env: 'node\r': No such file or
// directory". npm's own installer repairs the shebang line, but bun, pnpm and yarn don't, so Forge boxes hit it.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const bins = typeof pkg.bin === "string" ? [pkg.bin] : Object.values(pkg.bin ?? {});
let fixed = 0;
for (const rel of bins) {
  const file = join(root, rel);
  const text = readFileSync(file, "utf8");
  if (!text.startsWith("#!")) throw new Error(`${rel}: a bin command must start with a shebang line`);
  if (text.includes("\r")) {
    writeFileSync(file, text.replace(/\r\n?/g, "\n"));
    fixed++;
  }
}
console.log(`bin line endings: ${bins.length} commands checked${fixed ? `, ${fixed} rewritten with LF` : ""}`);
