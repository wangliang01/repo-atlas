/**
 * 榜单页的纯视图逻辑。与 React 分开：过滤、排序、比例尺与对比计算
 * 都能在 Node 测试里直接验证，组件只负责把结果画出来。
 */
import type { RankBoard, RankItem } from "./rankings.ts";

export type RankSort = "score" | "votes";

export type RankingStats = {
  champion: RankItem;
  maxScore: number;
  minScore: number;
  range: number;
  total: number;
  /** 只有带票数的榜单（大模型）才有 */
  totalVotes?: number;
};

export const COMPARE_LIMIT = 2;

export function getRankingStats(board: RankBoard): RankingStats {
  const scores = board.items.map((item) => item.score);
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);
  const votes = board.items
    .map((item) => item.votes)
    .filter((value): value is number => value !== undefined);

  return {
    champion: board.items.reduce((best, item) => (item.score > best.score ? item : best)),
    maxScore,
    minScore,
    range: maxScore - minScore,
    total: board.items.length,
    totalVotes: votes.length > 0 ? votes.reduce((sum, value) => sum + value, 0) : undefined,
  };
}

/**
 * 分值条以榜首为 100% 的真实比例尺。以前把区间首尾拉伸到 8%–100%，
 * 会让 0.54% 和 20.86% 看起来只差几倍，实际差 38 倍。
 */
export function scoreBarPercent(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) return 0;
  return Math.min(100, Math.max(0, (score / maxScore) * 100));
}

/** 按首次出现顺序去重，再用码点排序：不依赖 locale，服务端与浏览器结果一致 */
export function listVendors(items: readonly RankItem[]): string[] {
  const seen = new Set<string>();
  for (const item of items) {
    if (item.vendor) seen.add(item.vendor);
  }
  return [...seen].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function filterByVendor(items: readonly RankItem[], vendor: string | null): RankItem[] {
  if (vendor === null) return [...items];
  return items.filter((item) => item.vendor === vendor);
}

/**
 * 票数缺失的条目永远排在最后；同票同分时退回原始名次，
 * 保证排序结果稳定，不会因为数组顺序抖动。
 */
export function sortRankItems(items: readonly RankItem[], sort: RankSort): RankItem[] {
  const copy = [...items];
  if (sort === "score") {
    return copy.sort((a, b) => b.score - a.score || a.rank - b.rank);
  }
  return copy.sort((a, b) => {
    if (a.votes === undefined && b.votes === undefined) return a.rank - b.rank;
    if (a.votes === undefined) return 1;
    if (b.votes === undefined) return -1;
    return b.votes - a.votes || a.rank - b.rank;
  });
}

/** 最多两项；选第三项时挤掉最早选的那项，避免出现「点了没反应」 */
export function toggleCompareSelection(selected: readonly string[], name: string): string[] {
  if (selected.includes(name)) return selected.filter((item) => item !== name);
  if (selected.length < COMPARE_LIMIT) return [...selected, name];
  return [...selected.slice(1), name];
}

export type RankComparison = {
  a: RankItem;
  b: RankItem;
  scoreDiff: number;
  rankDiff: number;
  votesDiff?: number;
  scoreLeader: "a" | "b" | "tie";
  votesLeader?: "a" | "b" | "tie";
};

export function compareRankItems(a: RankItem, b: RankItem): RankComparison {
  const hasVotes = a.votes !== undefined && b.votes !== undefined;
  const votesDiff = hasVotes ? Math.abs(a.votes! - b.votes!) : undefined;
  const scoreLeader = a.score === b.score ? "tie" : a.score > b.score ? "a" : "b";
  const votesLeader = !hasVotes
    ? undefined
    : a.votes === b.votes
      ? "tie"
      : a.votes! > b.votes!
        ? "a"
        : "b";

  return {
    a,
    b,
    scoreDiff: Math.abs(a.score - b.score),
    rankDiff: Math.abs(a.rank - b.rank),
    votesDiff,
    scoreLeader,
    votesLeader,
  };
}

/** 千分位手写，不用 toLocaleString：Node 与浏览器的默认 locale 可能不同 */
export function formatCount(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 大模型 Elo 按整数展示，其余榜单保留两位小数 */
export function formatRankScore(score: number, integer: boolean): string {
  return score.toFixed(integer || Number.isInteger(score) ? 0 : 2);
}
