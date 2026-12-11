import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const tokenFile = "src/app/globals.css";
const base = process.argv[2] ?? "HEAD";
const hexColor = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])/i;
const colorFunction = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[-+.\d]/i;
const semanticColor = /--(?:bg|border|text)-[\w-]+/g;
const tokenDeclaration = /^\s*--(?:bg|border|text|color)-[\w-]+\s*:/;
const themeCss = [tokenFile, "node_modules/tailwindcss/theme.css"]
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
const tokens = new Set(
  [...themeCss.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((match) => match[1])
);
const violations = [];

function isUiFile(file) {
  return /^src\/.+\.(?:css|tsx|ts)$/.test(file) && !/\.(?:test|spec)\./.test(file);
}

function inspect(file, lineNumber, line) {
  if (!isUiFile(file) || (file === tokenFile && tokenDeclaration.test(line))) return;

  if (hexColor.test(line) || colorFunction.test(line)) {
    violations.push(`${file}:${lineNumber} Define the color in ${tokenFile} and reference its token.`);
  }

  for (const token of line.match(semanticColor) ?? []) {
    if (!tokens.has(token)) {
      violations.push(`${file}:${lineNumber} Undefined design token ${token}.`);
    }
  }
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const baseTree = git("rev-parse", "--verify", "--end-of-options", `${base}^{tree}`).trim();
const diff = git(
  "-c", "core.quotePath=false", "diff", "--no-prefix", "--no-ext-diff",
  "--no-color", "-U0", baseTree, "--", "src"
);
let file = "";
let lineNumber = 0;

for (const line of diff.split("\n")) {
  if (line.startsWith("diff --git ")) {
    file = "";
  } else if (line.startsWith("+++ ")) {
    file = line.slice(4).trimEnd();
  } else if (line.startsWith("@@ ")) {
    lineNumber = Number(line.match(/\+(\d+)(?:,\d+)? @@/)?.[1]);
  } else if (line.startsWith("+")) {
    inspect(file, lineNumber++, line.slice(1));
  }
}

for (const path of git("ls-files", "--others", "--exclude-standard", "-z", "--", "src").split("\0")) {
  if (isUiFile(path)) {
    readFileSync(path, "utf8").split("\n").forEach((line, index) => inspect(path, index + 1, line));
  }
}

if (violations.length) {
  process.stderr.write(`${violations.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("Design token check passed.\n");
}
