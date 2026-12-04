import assert from "node:assert/strict";
import { test } from "node:test";
import { RANK_BOARDS, type RankItem } from "./rankings.ts";
import {
  COMPARE_LIMIT,
  compareRankItems,
  filterByVendor,
  formatCount,
  formatRankScore,
  getRankingStats,
  listVendors,
  scoreBarPercent,
  sortRankItems,
  toggleCompareSelection,
} from "./ranking-view.ts";

const item = (rank: number, score: number, votes?: number, vendor?: string): RankItem => ({
  rank,
  name: `item-${rank}`,
  score,
  votes,
  vendor,
});

test("概览：榜首取最高分，区间与样本量来自全榜", () => {
  for (const board of RANK_BOARDS) {
    const stats = getRankingStats(board);
    assert.equal(stats.champion.name, board.items[0].name, `${board.label} 榜首不是第一名`);
    assert.equal(stats.maxScore, board.items[0].score);
    assert.equal(stats.minScore, board.items[board.items.length - 1].score);
    assert.equal(stats.range, stats.maxScore - stats.minScore);
    assert.ok(stats.range > 0);
    assert.equal(stats.total, 30);
  }
});

test("概览：只有大模型榜统计总票数，且等于全部票数之和", () => {
  const models = getRankingStats(RANK_BOARDS[0]);
  assert.equal(models.totalVotes, 1_201_008);
  assert.equal(getRankingStats(RANK_BOARDS[1]).totalVotes, undefined);
  assert.equal(getRankingStats(RANK_BOARDS[2]).totalVotes, undefined);
});

test("比例尺：以榜首为 100%，不再把区间首尾拉伸成 8%–100%", () => {
  const max = 20.86;
  assert.equal(scoreBarPercent(max, max), 100);
  // Python 20.86% 与 Ruby 0.54% 真实相差 38 倍，旧算法会显示成 100% 与 8%
  assert.ok(Math.abs(scoreBarPercent(0.54, max) - 2.5887) < 0.001);
  assert.ok(scoreBarPercent(10.43, max) > 49 && scoreBarPercent(10.43, max) < 51);
});

test("比例尺边界：0 分、负分、非有限值与 0 基准都收敛到安全值", () => {
  assert.equal(scoreBarPercent(0, 100), 0);
  assert.equal(scoreBarPercent(-5, 100), 0);
  assert.equal(scoreBarPercent(50, 0), 0);
  assert.equal(scoreBarPercent(Number.NaN, 100), 0);
  assert.equal(scoreBarPercent(100, 50), 100);
});

test("比例尺：每条真实榜单的宽度都在 0–100，且榜首恰为 100", () => {
  for (const board of RANK_BOARDS) {
    const max = getRankingStats(board).maxScore;
    const widths = board.items.map((entry) => scoreBarPercent(entry.score, max));
    assert.equal(widths[0], 100, `${board.label} 榜首不是满格`);
    for (const width of widths) {
      assert.ok(width >= 0 && width <= 100, `${board.label} 分数条宽度越界：${width}`);
    }
    // 单调不增：分数降序的榜单画出来不能出现后一名更长的条
    for (let i = 1; i < widths.length; i += 1) {
      assert.ok(widths[i] <= widths[i - 1] + 1e-9, `${board.label} 第 ${i + 1} 条比上一条长`);
    }
  }
});

test("厂商：只从有厂商数据的榜单取，按码点排序且不重复", () => {
  assert.deepEqual(listVendors(RANK_BOARDS[0].items), [
    "Anthropic",
    "Google",
    "Meta",
    "Moonshot AI",
    "Muse",
    "Qwen",
    "Xiaomi",
    "Z.ai",
  ]);
  assert.deepEqual(listVendors(RANK_BOARDS[1].items), []);
  assert.deepEqual(listVendors(RANK_BOARDS[2].items), []);
});

test("厂商过滤：null 保留全部，指定厂商只留该厂商，未知厂商返回空", () => {
  const models = RANK_BOARDS[0].items;
  assert.equal(filterByVendor(models, null).length, models.length);
  const google = filterByVendor(models, "Google");
  assert.ok(google.length > 0);
  assert.ok(google.every((entry) => entry.vendor === "Google"));
  assert.deepEqual(filterByVendor(models, "不存在的厂商"), []);
  // 用 readonly 视图比较，避免 readonly 元组与可变数组被判为无重叠
  const original: readonly RankItem[] = models;
  assert.equal(filterByVendor(models, null) === original, false, "不应直接返回原数组");
});

test("排序：按分数降序，同分时保持原始名次稳定", () => {
  const items = [item(3, 1), item(1, 9), item(2, 1)];
  assert.deepEqual(
    sortRankItems(items, "score").map((entry) => entry.rank),
    [1, 2, 3],
  );
  assert.deepEqual(
    items.map((entry) => entry.rank),
    [3, 1, 2],
    "排序不应改动入参",
  );
});

test("排序：按票数降序，缺票数的条目永远排在最后", () => {
  const items = [item(1, 10, undefined), item(2, 9, 500), item(3, 8, 900)];
  assert.deepEqual(
    sortRankItems(items, "votes").map((entry) => entry.rank),
    [3, 2, 1],
  );
  const noVotes = [item(1, 10), item(2, 9)];
  assert.deepEqual(
    sortRankItems(noVotes, "votes").map((entry) => entry.rank),
    [1, 2],
    "都没有票数时按原始名次",
  );
});

test("排序：同票数时按原始名次，结果可复现", () => {
  const items = [item(2, 9, 500), item(1, 10, 500), item(3, 8, 500)];
  assert.deepEqual(
    sortRankItems(items, "votes").map((entry) => entry.rank),
    [1, 2, 3],
  );
});

test("双项对比：最多选两项，第三项挤掉最早的选择，再点取消", () => {
  assert.deepEqual(toggleCompareSelection([], "A"), ["A"]);
  assert.deepEqual(toggleCompareSelection(["A"], "B"), ["A", "B"]);
  assert.deepEqual(toggleCompareSelection(["A", "B"], "C"), ["B", "C"]);
  assert.deepEqual(toggleCompareSelection(["A", "B"], "A"), ["B"]);
  assert.equal(COMPARE_LIMIT, 2);
});

test("双项对比：分数差、排名差、票数差都取绝对值，并标出领先方", () => {
  const a = item(1, 1538.87, 4255);
  const b = item(4, 1514.12, 18959);
  const comparison = compareRankItems(a, b);
  assert.ok(Math.abs(comparison.scoreDiff - 24.75) < 1e-9);
  assert.equal(comparison.rankDiff, 3);
  assert.equal(comparison.votesDiff, 14704);
  assert.equal(comparison.scoreLeader, "a");
  assert.equal(comparison.votesLeader, "b");
});

test("双项对比：同分同票标记 tie，缺票数时票数差为空", () => {
  const tie = compareRankItems(item(1, 100, 10), item(2, 100, 10));
  assert.equal(tie.scoreLeader, "tie");
  assert.equal(tie.votesLeader, "tie");
  assert.equal(tie.votesDiff, 0);

  const noVotes = compareRankItems(item(1, 20.86), item(2, 11.48));
  assert.equal(noVotes.votesDiff, undefined);
  assert.equal(noVotes.votesLeader, undefined);
});

test("格式化：计数带千分位，分数按榜单精度展示", () => {
  assert.equal(formatCount(1_201_008), "1,201,008");
  assert.equal(formatCount(999), "999");
  assert.equal(formatRankScore(1538.87, true), "1539");
  assert.equal(formatRankScore(1538.87, false), "1538.87");
  assert.equal(formatRankScore(100, false), "100");
});
