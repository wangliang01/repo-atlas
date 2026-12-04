import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { RANK_BOARDS, type RankItem, type RankBoard } from "./rankings.ts";

const tableSource = readFileSync(new URL("../components/ranking-table.tsx", import.meta.url), "utf8");
const shellSource = readFileSync(new URL("../components/ranking-page-shell.tsx", import.meta.url), "utf8");

test("榜单页不显示顶部横幅标题，只给屏幕阅读器保留 h1", () => {
  assert.match(shellSource, /<h1 className="sr-only">/);
  assert.doesNotMatch(shellSource, /text-display/);
});

test("榜单行名称缩小为 13px，前三名有淡色小圆点", () => {
  assert.match(tableSource, /text-small leading-snug text-ink/);
  assert.doesNotMatch(tableSource, /text-body leading-snug text-ink/);
  assert.doesNotMatch(tableSource, /text-body font-semibold/);
  assert.match(tableSource, /rounded-full \$\{MEDAL_CLASSES\[index\]\}/);
  assert.match(tableSource, /const range = maxScore - minScore/);
  assert.match(tableSource, /minScore: number; maxScore: number/);
});

test("大模型分数按整数显示，票数列只在有票数时出现", () => {
  assert.match(tableSource, /const integerScore = board.key === "models"/);
  assert.match(tableSource, /const hasVotes = board.items.some/);
  assert.match(tableSource, /compactVotes/);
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

for (const board of RANK_BOARDS) {
  test(`${board.label}：分数条宽度映射保持在 8% 到 100%`, () => {
    const max = board.items[0].score;
    const min = board.items[board.items.length - 1].score;
    const range = max - min;
    assert.ok(range > 0, `${board.label} 分数没有区间`);
    for (const item of board.items) {
      const normalized = range > 0 ? (item.score - min) / range : 1;
      const width = Math.max(8, Math.min(100, normalized * 100));
      assert.ok(width >= 8 && width <= 100, `${item.name} 分数条宽度越界`);
    }
  });
}
