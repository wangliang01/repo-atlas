/**
 * 推荐项目卡的抽样纯函数。与 UI 分开：客户端组件只负责调用，
 * 抽样规则可以在 Node 测试里直接验证。
 */
export type RecommendationItem = {
  /** 详情页 slug，同时也是去重键 */
  slug: string;
  name: string;
  /** 一句话中文简介 */
  summary: string;
  /** 最新快照里的 star 数；快照还没统计时留空 */
  stars?: number;
};

export const RECOMMENDATION_COUNT = 5;

type SampleOptions = {
  /** 上一批结果；传入后会尽量避开，实现「换一换」 */
  previous?: readonly RecommendationItem[];
  /** 测试注入的随机源；默认 Math.random */
  random?: () => number;
};

/** 去重保序：同一个 slug 只留第一次出现的那条 */
function dedupe(pool: readonly RecommendationItem[]): RecommendationItem[] {
  const seen = new Set<string>();
  return pool.filter((item) => {
    if (seen.has(item.slug)) return false;
    seen.add(item.slug);
    return true;
  });
}

/** 部分 Fisher-Yates：只洗前 k 个，取前 k 个；不改动入参 */
function takeShuffled(items: readonly RecommendationItem[], k: number, random: () => number): RecommendationItem[] {
  const copy = [...items];
  const size = Math.min(k, copy.length);
  for (let i = 0; i < size; i += 1) {
    const j = i + Math.floor(random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, size);
}

/**
 * 从池子里抽最多 count 条不重复项目。
 *
 * 换一批时优先只用上一批没出现过的项目；新鲜项目不够才回填旧项目，
 * 因此只要池子里还有一条没见过的，新批次就一定与上一批不同。
 */
export function sampleRecommendations(
  pool: readonly RecommendationItem[],
  count: number = RECOMMENDATION_COUNT,
  options: SampleOptions = {},
): RecommendationItem[] {
  const { previous = [], random = Math.random } = options;
  const unique = dedupe(pool);
  if (count <= 0 || unique.length === 0) return [];

  // 池子不够装满一批：全给出去，随机顺序只为不总按收录顺序排
  if (unique.length <= count) return takeShuffled(unique, unique.length, random);

  const previousSlugs = new Set(previous.map((item) => item.slug));
  const fresh = unique.filter((item) => !previousSlugs.has(item.slug));
  const stale = unique.filter((item) => previousSlugs.has(item.slug));

  if (fresh.length >= count) return takeShuffled(fresh, count, random);
  return [...takeShuffled(fresh, fresh.length, random), ...takeShuffled(stale, count - fresh.length, random)];
}
