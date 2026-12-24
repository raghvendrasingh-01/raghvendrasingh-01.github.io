import fs from "node:fs";
import path from "node:path";

const ARENA_PATH = path.resolve("public/data/arena-stats.json");
const STATS_TEX_PATH = path.resolve("resume/stats.tex");

const parseExistingStats = (content) => {
  const result = {};
  const regex = /\\newcommand\{\\(\w+)\}\{(\d+)\}/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    result[match[1]] = Number.parseInt(match[2], 10);
  }
  return result;
};

const toPositiveInt = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    return null;
  }
  return n;
};

const guardMonotonic = (incoming, previous) => {
  const prev = toPositiveInt(previous);
  const next = toPositiveInt(incoming);
  if (next === null) {
    return prev ?? 0;
  }
  if (prev !== null && next < prev) {
    return prev;
  }
  return next;
};

const emitChanged = (changed) => {
  const line = `changed=${changed ? "true" : "false"}`;
  console.log(line);
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${line}\n`);
  }
};

const arena = JSON.parse(fs.readFileSync(ARENA_PATH, "utf8"));
const statsExists = fs.existsSync(STATS_TEX_PATH);
const existing = statsExists
  ? parseExistingStats(fs.readFileSync(STATS_TEX_PATH, "utf8"))
  : {};

const rawLcSubmissions = Object.values(arena?.leetcode?.calendar ?? {}).reduce(
  (sum, count) => {
    const n = Number(count);
    return Number.isFinite(n) && n > 0 ? sum + Math.trunc(n) : sum;
  },
  0
);

const lcSolved = guardMonotonic(arena?.leetcode?.totalSolved, existing.lcSolved);
const cfSolved = guardMonotonic(arena?.codeforces?.totalSolved, existing.cfSolved);
const lcRating = guardMonotonic(arena?.leetcode?.rating, existing.lcRating);
const lcSubmissions = guardMonotonic(rawLcSubmissions, existing.lcSubmissions);
const totalSolved = guardMonotonic(lcSolved + cfSolved, existing.totalSolved);

const nextValues = {
  lcSolved,
  cfSolved,
  totalSolved,
  lcRating,
  lcSubmissions,
};

const keys = ["lcSolved", "cfSolved", "totalSolved", "lcRating", "lcSubmissions"];
const changed =
  !statsExists || keys.some((key) => nextValues[key] !== existing[key]);

if (changed) {
  const content = keys
    .map((key) => `\\newcommand{\\${key}}{${nextValues[key]}}`)
    .join("\n") + "\n";
  fs.mkdirSync(path.dirname(STATS_TEX_PATH), { recursive: true });
  fs.writeFileSync(STATS_TEX_PATH, content);
}

emitChanged(changed);
