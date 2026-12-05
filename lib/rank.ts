/**
 * 榜单数据层：content/rank/*.json 由 scripts/sync-rank.mjs 从一手源抓取。
 * 三个源各自的方法论不同，页面上要写清楚，不冒充同一把尺子：
 * - 模型：Artificial Analysis 的基准跑分（智能指数），不是用户投票；
 * - 语言：TIOBE 指数，按搜索引擎提及度算份额；
 * - 数据库：DB-Engines 热度分，按网站提及、招聘、讨论等加权。
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { DbEntry, LangEntry, ModelEntry, RankDbs, RankLangs, RankModels } from "./rank-shared.ts";

export * from "./rank-shared.ts";

const RANK_DIR = join(process.cwd(), "content", "rank");

const modelEntry: z.ZodType<ModelEntry> = z.object({
  name: z.string().min(1),
  creator: z.string().min(1),
  intelligenceIndex: z.number(),
  contextWindowTokens: z.number().nullable(),
  openWeights: z.boolean(),
  reasoning: z.boolean(),
  priceClass: z.string().nullable(),
});

const langEntry: z.ZodType<LangEntry> = z.object({
  rank: z.number().int().positive(),
  rankYearAgo: z.number().int().positive().nullable(),
  name: z.string().min(1),
  rating: z.string().min(1),
  change: z.string().nullable(),
});

const dbEntry: z.ZodType<DbEntry> = z.object({
  rank: z.number().int().positive(),
  rankMonthAgo: z.number().int().positive().nullable(),
  rankYearAgo: z.number().int().positive().nullable(),
  name: z.string().min(1),
  models: z.string().min(1),
  score: z.number(),
  changeMonth: z.string().nullable(),
  changeYear: z.string().nullable(),
});

function rankFile<T>(file: string, entry: z.ZodType<T>) {
  const schema = z.object({
    version: z.literal(1),
    fetchedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    source: z.string().url(),
    list: z.array(entry).min(1),
  });
  const raw = readFileSync(join(RANK_DIR, file), "utf8");
  const parsed = schema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error(`content/rank/${file} 校验失败：${parsed.error.issues[0]?.message}`);
  }
  return parsed.data;
}

export function getRankModels(): RankModels {
  return rankFile("models.json", modelEntry);
}

export function getRankLangs(): RankLangs {
  return rankFile("langs.json", langEntry);
}

export function getRankDbs(): RankDbs {
  return rankFile("dbs.json", dbEntry);
}
