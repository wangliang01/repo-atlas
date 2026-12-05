/**
 * 全站搜索的纯匹配层。索引由服务端构建（见 search-index.ts），这里不碰 fs，
 * 客户端组件和 Node 测试都能直接跑。
 */
export type SearchKind = "repo" | "note" | "ranking" | "quiz";

export type SearchEntry = {
  /** 稳定唯一键，React key 与去重都用它 */
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  /** 站内路由，点击直达 */
  href: string;
  /** 补充检索词，例如标签、技术栈、专题名 */
  keywords: string;
};

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  repo: "精选项目",
  note: "笔记",
  ranking: "榜单",
  quiz: "测验",
};

/** 标题命中比副标题、关键词更相关，用来给结果排序 */
function scoreEntry(entry: SearchEntry, terms: readonly string[]): number {
  const title = entry.title.toLowerCase();
  const subtitle = entry.subtitle.toLowerCase();
  const keywords = entry.keywords.toLowerCase();

  let score = 0;
  for (const term of terms) {
    if (title.includes(term)) score += 3;
    else if (subtitle.includes(term)) score += 2;
    else if (keywords.includes(term)) score += 1;
    else return 0; // 有一个词没命中就不算匹配
  }
  return score;
}

/** 打分并过滤，同分保持索引顺序，避免同一查询每次结果顺序漂移 */
function rankEntries(
  entries: readonly SearchEntry[],
  terms: readonly string[],
): { entry: SearchEntry; score: number }[] {
  return entries
    .map((entry) => ({ entry, score: scoreEntry(entry, terms) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

function parseTerms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function search(
  entries: readonly SearchEntry[],
  query: string,
  limit = 20,
): SearchEntry[] {
  const terms = parseTerms(query);
  if (terms.length === 0 || limit <= 0) return [];

  return rankEntries(entries, terms)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

export type SearchGroup = {
  kind: SearchKind;
  label: string;
  entries: SearchEntry[];
};

const KIND_ORDER: readonly SearchKind[] = ["repo", "note", "ranking", "quiz"];

/** 按资源类型分组；空组不出现，类型顺序固定，与结果内部的得分顺序无关 */
export function groupSearchResults(entries: readonly SearchEntry[]): SearchGroup[] {
  return KIND_ORDER.map((kind) => ({
    kind,
    label: SEARCH_KIND_LABEL[kind],
    entries: entries.filter((entry) => entry.kind === kind),
  })).filter((group) => group.entries.length > 0);
}

/**
 * 先按类型分组、再按组限量。全局截断会让命中多的类型把其它类型整组挤掉
 * （搜 Agent 时精选几百条，测验题一条不剩），所以每个 kind 单独留名额。
 */
export function searchGrouped(
  entries: readonly SearchEntry[],
  query: string,
  perKindLimit = 6,
): SearchGroup[] {
  const terms = parseTerms(query);
  if (terms.length === 0 || perKindLimit <= 0) return [];

  const ranked = rankEntries(entries, terms);
  return KIND_ORDER.map((kind) => ({
    kind,
    label: SEARCH_KIND_LABEL[kind],
    entries: ranked
      .filter(({ entry }) => entry.kind === kind)
      .slice(0, perKindLimit)
      .map(({ entry }) => entry),
  })).filter((group) => group.entries.length > 0);
}
