// 三个榜单的一手源同步：Artificial Analysis（模型）/ TIOBE（语言）/ DB-Engines（数据库）。
// 只写 content/rank/*.json，不写其它；fetchedAt 用来发现数据过期。
// 用法：node scripts/sync-rank.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const get = (url, extra = []) =>
  execFileSync("curl", ["-sSL", "--max-time", "60", "-A", UA, ...extra, url], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

/** 从一段文本里扫出所有以 marker 开头、括号配平的 JSON 对象 */
function scanObjects(text, marker) {
  const out = [];
  let from = 0;
  for (;;) {
    const start = text.indexOf(marker, from);
    if (start === -1) break;
    const obj = tryParseBalanced(text, start);
    if (obj) out.push(obj);
    from = start + marker.length;
  }
  return out;
}

function tryParseBalanced(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

// ---- 模型：Artificial Analysis（RSC 流里是转义一层的 JSON，先还原引号再扫） ----
function syncModels() {
  const raw = get("https://artificialanalysis.ai/leaderboards/models");
  // 只还原引号这一层：模型对象嵌在 RSC 字符串里，多还原反斜杠会碰坏内层转义
  const unescaped = raw.replace(/\\"/g, '"');
  const models = scanObjects(unescaped, '{"id":"')
    .filter(
      (m) =>
        typeof m.name === "string" &&
        typeof m.modelCreatorName === "string" &&
        "intelligenceIndex" in m &&
        "isOpenWeights" in m,
    )
    .filter((m) => m.deprecated !== true && m.intelligenceIndex != null)
    .map((m) => ({
      name: m.name,
      creator: m.modelCreatorName,
      intelligenceIndex: m.intelligenceIndex,
      contextWindowTokens: m.contextWindowTokens ?? null,
      openWeights: m.isOpenWeights === true,
      reasoning: m.isReasoning === true,
      priceClass: m.priceClass ?? null,
    }));
  const seen = new Set();
  const unique = models.filter((m) => (seen.has(m.name) ? false : (seen.add(m.name), true)));
  unique.sort((a, b) => b.intelligenceIndex - a.intelligenceIndex);
  return unique;
}

// ---- 语言：TIOBE（标准表格） ----
function syncLangs() {
  const raw = get("https://www.tiobe.com/tiobe-index/");
  const strip = (cell) =>
    cell
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .trim();
  const rows = [...raw.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((m) =>
    [...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map((c) => strip(c[1])),
  );
  const header = rows.find((r) => r.includes("Programming Language"));
  if (!header) throw new Error("TIOBE 表头没找到，页面可能改版");
  const langs = rows
    .filter((r) => r.length >= 7 && /^\d+$/.test(r[0]) && r[4] && /%$/.test(r[5]))
    .map((r) => ({
      rank: Number(r[0]),
      rankYearAgo: Number(r[1]),
      name: r[4],
      rating: r[5],
      change: r[6] || null,
    }));
  if (langs.length < 20) throw new Error(`TIOBE 只解析出 ${langs.length} 行，疑似改版`);
  return langs;
}

// ---- 数据库：DB-Engines（省略闭合标签，按 <tr 切块） ----
function syncDbs() {
  const raw = get("https://db-engines.com/en/ranking");
  const strip = (cell) =>
    cell
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const toRank = (s) => {
    const n = Number((s || "").replace(".", "").trim());
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  const blocks = raw.split(/<tr[^>]*>/).slice(1);
  const dbs = [];
  for (const block of blocks) {
    // 空单元格要保留占位，否则名次/变化列会错位；infobox 的 <span> 噪声截掉
    const cells = block
      .split(/<t[dh][^>]*>/)
      .slice(1)
      .map((cell) => strip(cell.split("<span")[0]));
    // 名次三列形如 "12."，第 4 列名称，第 5 列模型类别，第 6 列分数
    if (cells.length < 6 || !/^\d+\.$/.test(cells[0])) continue;
    const score = Number(cells[5]);
    if (!Number.isFinite(score)) continue;
    dbs.push({
      rank: Number(cells[0].replace(".", "")),
      rankMonthAgo: toRank(cells[1]),
      rankYearAgo: toRank(cells[2]),
      name: cells[3],
      models: cells[4],
      score,
      changeMonth: cells[6] || null,
      changeYear: cells[7] || null,
    });
  }
  if (dbs.length < 100) throw new Error(`DB-Engines 只解析出 ${dbs.length} 行，疑似改版`);
  return dbs;
}

const fetchedAt = new Date().toISOString().slice(0, 10);
const dir = join(process.cwd(), "content", "rank");
mkdirSync(dir, { recursive: true });

const jobs = [
  ["models", syncModels, "https://artificialanalysis.ai/leaderboards/models"],
  ["langs", syncLangs, "https://www.tiobe.com/tiobe-index/"],
  ["dbs", syncDbs, "https://db-engines.com/en/ranking"],
];

for (const [name, fn, source] of jobs) {
  const list = fn();
  const payload = { version: 1, fetchedAt, source, list };
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`${name}: ${list.length} 行 <- ${source}`);
}
