/**
 * 榜单的纯数据定义与客户端辅助函数（不引入 node:fs，可在 Client Component 安全引用）
 */

export type ModelEntry = {
  name: string;
  creator: string;
  intelligenceIndex: number;
  contextWindowTokens: number | null;
  openWeights: boolean;
  reasoning: boolean;
  priceClass: string | null;
};

export type LangEntry = {
  rank: number;
  rankYearAgo: number | null;
  name: string;
  rating: string;
  change: string | null;
};

export type DbEntry = {
  rank: number;
  rankMonthAgo: number | null;
  rankYearAgo: number | null;
  name: string;
  models: string;
  score: number;
  changeMonth: string | null;
  changeYear: string | null;
};

export type RankPayload<T> = {
  version: 1;
  fetchedAt: string;
  source: string;
  list: T[];
};

export type RankModels = RankPayload<ModelEntry>;
export type RankLangs = RankPayload<LangEntry>;
export type RankDbs = RankPayload<DbEntry>;

/** DB-Engines 的模型类别子榜：按 models 字段包含关系筛，顺序即 tab 顺序 */
export const DB_CATEGORIES = [
  { label: "全部", match: null },
  { label: "关系型", match: "Relational" },
  { label: "键值", match: "Key-value" },
  { label: "文档", match: "Document" },
  { label: "时序", match: "Time Series" },
  { label: "图", match: "Graph" },
  { label: "搜索", match: "Search engine" },
  { label: "向量", match: "Vector" },
] as const;

export function filterDbsByCategory<T extends { models: string }>(
  list: T[],
  match: string | null,
): T[] {
  if (!match) return list;
  const lower = match.toLowerCase();
  return list.filter((db) => db.models.toLowerCase().includes(lower));
}

/** 「+1.80%」/「-23.64」这类变化值：正负号决定颜色与箭头，空值返回 null */
export function changeTone(value: string | null): { text: string; up: boolean } | null {
  if (!value) return null;
  const num = Number(value.replace(/[%+]/g, ""));
  if (!Number.isFinite(num) || num === 0) return { text: value, up: false };
  return { text: value, up: num > 0 };
}
