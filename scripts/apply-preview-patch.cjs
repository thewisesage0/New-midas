const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const partsDir = path.join(root, ".yakira-preview-patch");
if (existsSync(partsDir)) {
  const parts = readdirSync(partsDir)
    .filter((name) => /^\\d{3}(?:-\\d{3})?\\.txt$/.test(name))
    .sort();
  if (parts.length) {
    const base64 = parts.map((name) => readFileSync(path.join(partsDir, name), "utf8")).join("");
    const archive = path.join(root, ".yakira-preview-patch.tar.gz");
    writeFileSync(archive, Buffer.from(base64, "base64"));
    execFileSync("tar", ["-xzf", archive, "-C", root], { stdio: "inherit" });
    unlinkSync(archive);
    rmSync(partsDir, { recursive: true, force: true });
    execFileSync("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], { stdio: "inherit" });
  }
}
