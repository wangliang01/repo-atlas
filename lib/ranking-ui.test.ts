import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { RANK_BOARDS, type RankItem, type RankBoard } from "./rankings.ts";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const boardView = read("components/ranking-board-view.tsx");
const podium = read("components/ranking-podium.tsx");
const shellSource = read("components/ranking-page-shell.tsx");
const rankColors = read("app/ranking-colors.css");

test("榜单页不显示顶部横幅标题，只给屏幕阅读器保留 h1", () => {
  assert.match(shellSource, /<h1 className="sr-only">/);
  assert.doesNotMatch(shellSource, /text-display/);
});

test("三甲领奖台与指标概览排在表格之前", () => {
  assert.match(boardView, /<RankingPodium board=\{board\} \/>/);
  assert.ok(
    boardView.indexOf("<RankingPodium") < boardView.indexOf("<table"),
    "领奖台必须在表格上方",
  );
  // 概览的四块指标：榜首、区间极差、样本总量，以及总票数（无票数榜单退回指标名）
  assert.match(podium, /榜首/);
  assert.match(podium, /区间极差/);
  assert.match(podium, /样本总量/);
  assert.match(podium, /stats\.totalVotes === undefined \? "指标" : "总票数"/);
  // 三甲顺序在 md 以上把冠军放中间，窄屏仍按名次读
  assert.match(podium, /md:order-2/);
});

test("领奖台金银铜配色只收在 ranking-colors.css，且暗色有单独一档", () => {
  for (const level of [1, 2, 3]) {
    assert.match(podium, new RegExp(`rank-podium-${level}`), `领奖台缺 rank-podium-${level}`);
    assert.match(rankColors, new RegExp(`\\.rank-podium-${level} \\{`), `配色表缺 .rank-podium-${level}`);
    assert.match(
      rankColors,
      new RegExp(`\\.dark \\.rank-podium-${level} \\{`),
      `.rank-podium-${level} 缺暗色覆盖`,
    );
  }
  // 榜单专属色不许进全局 token
  assert.doesNotMatch(read("app/globals.css"), /rank-podium/);
});

test("分值条按榜首为 100% 的真实比例尺，不再把区间拉伸成 8%–100%", () => {
  assert.match(boardView, /scoreBarPercent\(item\.score, maxScore\)/);
  assert.doesNotMatch(boardView, /Math\.max\(8/, "旧的 8% 下限还在");
  assert.doesNotMatch(boardView, /minScore/, "分值条不应再依赖区间最小值");
  // 冗余的「占榜首」与「差距」列被精简掉
  assert.doesNotMatch(boardView, /占榜首/);
  assert.doesNotMatch(boardView, /差距/);
});

test("榜单行名称 13px，前三名保留淡色小圆点", () => {
  assert.match(boardView, /text-small leading-snug text-ink/);
  assert.doesNotMatch(boardView, /text-body leading-snug text-ink/);
  assert.match(boardView, /MEDAL_CLASSES\[item\.rank - 1\]/);
});

test("厂商筛选、排序与双项对比都接在纯函数上", () => {
  for (const fn of [
    "filterByVendor",
    "sortRankItems",
    "toggleCompareSelection",
    "compareRankItems",
    "listVendors",
  ]) {
    assert.ok(boardView.includes(fn), `组件没接 ${fn}`);
  }
  // 厂商筛选只在该榜有厂商数据时出现，排序里的「票数」同理
  assert.match(boardView, /vendors\.length > 0/);
  assert.match(boardView, /hasVotes \?/);
  assert.match(boardView, /aria-pressed=\{vendor === name\}/);
  assert.match(boardView, /aria-pressed=\{sort === "votes"\}/);
});

test("对比面板展示分数差、排名差与票数差", () => {
  assert.match(boardView, /aria-label="双项对比"/);
  assert.match(boardView, /分数差/);
  assert.match(boardView, /排名差/);
  assert.match(boardView, /票数差/);
  // 只有选满两项才出现面板
  assert.match(boardView, /\{first && second \?/);
});

test("大模型分数按整数显示，票数列只在有票数时出现", () => {
  assert.match(boardView, /const integer = board\.key === "models"/);
  assert.match(boardView, /board\.items\.some\(\(item\) => item\.votes !== undefined\)/);
  assert.match(boardView, /compactVotes/);
});

test("只有大模型榜单带票数，且与 Prompeteer 前 30 名相同", () => {
  const boards = Object.fromEntries(
    RANK_BOARDS.map((board) => [board.key, board as RankBoard]),
  ) as Record<RankBoard["key"], RankBoard>;
  const itemAt = (key: RankBoard["key"], index: number): RankItem => boards[key].items[index];
  assert.equal(boards.models.items.filter((item) => item.votes !== undefined).length, 30);
  assert.equal(boards.languages.items.filter((item) => item.votes !== undefined).length, 0);
  assert.equal(boards.databases.items.filter((item) => item.votes !== undefined).length, 0);
  assert.equal(itemAt("models", 0).votes, 4255);
  assert.equal(itemAt("models", 9).votes, 84109);
  assert.equal(itemAt("models", 29).votes, 35486);
});

test("移动端三榜切换不靠左栏，md 以下常驻且标出当前榜", () => {
  assert.match(shellSource, /aria-label="切换榜单"/);
  assert.match(shellSource, /md:hidden/);
  assert.match(shellSource, /aria-current=\{on \? "page" : undefined\}/);
  // 三张榜都在切换条里
  assert.match(shellSource, /RANK_BOARDS\.map/);
});

test("右栏个人名片下方与窄屏 ShellStrip 都接推荐卡", () => {
  assert.match(shellSource, /getRecommendationPool\(\)/);
  assert.match(shellSource, /<RecommendedPicks variant="rail" pool=\{pool\} \/>/);
  assert.match(shellSource, /<RecommendedPicks variant="strip" pool=\{pool\} \/>/);
  // 推荐卡要排在个人名片之后
  assert.ok(
    shellSource.indexOf("variant=\"rail\"") < shellSource.indexOf("RecommendedPicks variant=\"rail\""),
    "推荐卡应在右栏个人名片下方",
  );
});

test("交互组件是 client 且渲染期不产生随机值，静态导出不会水合错位", () => {
  assert.ok(boardView.startsWith('"use client"'));
  assert.doesNotMatch(boardView, /Math\.random|Date\.now|new Date\(\)/);
});
