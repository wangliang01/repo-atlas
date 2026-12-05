import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getPicksSnapshot } from "./content.ts";
import { getAllRepoDetails } from "./repo-detail.ts";
import { getRecommendationPool } from "./recommendation-pool.ts";
import {
  RECOMMENDATION_COUNT,
  sampleRecommendations,
  type RecommendationItem,
} from "./recommendations.ts";

const root = new URL("../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), "utf8");

/** 固定种子的 LCG：同一颗种子跑出同一批顺序，测试不靠 Math.random 的运气 */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 2 ** 32;
  };
}

const item = (n: number): RecommendationItem => ({
  slug: `owner--repo-${n}`,
  name: `repo-${n}`,
  summary: `第 ${n} 个项目的摘要`,
  stars: n * 100,
});

const poolOf = (size: number): RecommendationItem[] =>
  Array.from({ length: size }, (_, index) => item(index));

const slugs = (items: readonly RecommendationItem[]) => items.map((entry) => entry.slug);

test("空池或 count 为 0 时返回空数组", () => {
  assert.deepEqual(sampleRecommendations([], RECOMMENDATION_COUNT), []);
  assert.deepEqual(sampleRecommendations(poolOf(3), 0), []);
});

test("池子比 count 小：返回全部项目且不重复", () => {
  const picked = sampleRecommendations(poolOf(3), RECOMMENDATION_COUNT, { random: seeded(1) });
  assert.equal(picked.length, 3);
  assert.equal(new Set(slugs(picked)).size, 3);
});

test("正常抽样：最多 count 条、条条不同、都来自池子", () => {
  const pool = poolOf(20);
  const picked = sampleRecommendations(pool, RECOMMENDATION_COUNT, { random: seeded(2) });
  assert.equal(picked.length, RECOMMENDATION_COUNT);
  assert.equal(new Set(slugs(picked)).size, RECOMMENDATION_COUNT);
  for (const entry of picked) {
    assert.ok(pool.some((candidate) => candidate.slug === entry.slug), `${entry.slug} 不在池子里`);
  }
});

test("同一种子结果稳定，且不会改动传入的池子", () => {
  const pool = poolOf(20);
  const before = slugs(pool);
  const first = sampleRecommendations(pool, 5, { random: seeded(3) });
  const second = sampleRecommendations(pool, 5, { random: seeded(3) });
  assert.deepEqual(slugs(first), slugs(second));
  assert.deepEqual(slugs(pool), before, "抽样不应打乱原池子");
});

test("换一换：候选充足时整批避开上一批，做到最大新鲜度", () => {
  const pool = poolOf(20);
  const previous = sampleRecommendations(pool, 5, { random: seeded(4) });
  const next = sampleRecommendations(pool, 5, { previous, random: seeded(5) });
  assert.equal(next.length, 5);
  assert.equal(new Set(slugs(next)).size, 5);
  const previousSlugs = new Set(slugs(previous));
  assert.equal(
    next.some((entry) => previousSlugs.has(entry.slug)),
    false,
    "候选充足时不应再抽到上一批的项目",
  );
});

test("换一换：候选只比 count 多一条，也保证集合不同并尽量换新", () => {
  const pool = poolOf(6);
  const previous = sampleRecommendations(pool, 5, { random: seeded(6) });
  const next = sampleRecommendations(pool, 5, { previous, random: seeded(7) });
  const previousSlugs = new Set(slugs(previous));
  const nextSlugs = new Set(slugs(next));

  assert.equal(next.length, 5);
  assert.equal(nextSlugs.size, 5);
  assert.notDeepEqual([...nextSlugs].sort(), [...previousSlugs].sort(), "换一换不能返回同一批");
  assert.equal(
    next.filter((entry) => !previousSlugs.has(entry.slug)).length,
    1,
    "唯一没见过的项目必须被带上",
  );
});

test("连续换一换：每一批都不会与上一批完全相同", () => {
  const pool = poolOf(12);
  const random = seeded(8);
  let previous = sampleRecommendations(pool, 5, { random });
  for (let round = 0; round < 20; round += 1) {
    const next = sampleRecommendations(pool, 5, { previous, random });
    assert.notDeepEqual([...slugs(next)].sort(), [...slugs(previous)].sort(), `第 ${round + 1} 轮重复了`);
    previous = next;
  }
});

test("池内有重复 slug 时先去重，不会在一批里出现两次", () => {
  const duplicated = [item(1), item(1), item(2), item(2), item(3)];
  const picked = sampleRecommendations(duplicated, 5, { random: seeded(9) });
  assert.equal(picked.length, 3);
  assert.equal(new Set(slugs(picked)).size, 3);
});

test("推荐池：覆盖全部精选详情，字段可直接用于卡片与站内跳转", () => {
  const pool = getRecommendationPool();
  const details = getAllRepoDetails();

  assert.equal(pool.length, details.length, "推荐池应覆盖全部精选详情");
  assert.equal(new Set(slugs(pool)).size, pool.length, "推荐池出现重复 slug");
  assert.deepEqual(
    [...slugs(pool)].sort(),
    details.map((detail) => detail.slug).sort(),
    "推荐池与详情页 slug 不一致",
  );

  for (const entry of pool) {
    assert.match(entry.slug, /^[a-z0-9._-]+--[a-z0-9._-]+$/, `${entry.slug} 不是详情页 slug`);
    assert.ok(entry.name.length > 0, `${entry.slug} 缺项目名`);
    assert.ok(entry.summary.length > 0, `${entry.slug} 缺中文简介`);
    assert.ok(entry.stars === undefined || Number.isInteger(entry.stars), `${entry.slug} 的 stars 不是整数`);
  }
});

test("推荐池：star 数取自最新快照，快照没统计的项目留空", () => {
  const snapshot = getPicksSnapshot();
  const stats = new Map((snapshot?.entries ?? []).map((entry) => [entry.repo.toLowerCase(), entry.stars]));
  const repoBySlug = new Map(getAllRepoDetails().map((detail) => [detail.slug, detail.data.repo.toLowerCase()]));
  const pool = getRecommendationPool();

  assert.ok(pool.some((entry) => entry.stars !== undefined), "推荐池一个 star 数都没带上");
  for (const entry of pool) {
    const repo = repoBySlug.get(entry.slug);
    assert.ok(repo, `${entry.slug} 在详情页里找不到`);
    assert.equal(entry.stars, stats.get(repo), `${entry.slug} 的 star 数与快照不一致`);
  }
});

test("推荐卡：客户端水合后才随机，静态导出不会产生 hydration mismatch", () => {
  const source = read("components/recommended-picks.tsx");
  assert.ok(source.startsWith('"use client"'), "推荐卡必须是 client 组件");
  assert.match(
    source,
    /useState<RecommendationItem\[\] \| null>\(null\)/,
    "初始状态必须是确定的空值，服务端与首次水合才能一致",
  );
  assert.match(
    source,
    /useEffect\(\(\) => \{[\s\S]*?sampleRecommendations/,
    "随机抽样必须放在 useEffect 里，水合后执行",
  );
  assert.ok(source.includes("RECOMMENDATION_COUNT"), "卡片没有和抽样器共用 5 条上限");
  assert.ok(source.includes("换一换"), "缺换一换按钮");
  assert.ok(source.includes("formatStars"), "星数没有格式化");
  assert.ok(source.includes("line-clamp-"), "简介没有做行数截断");
  assert.ok(source.includes("/picks/${item.slug}"), "没有跳转站内详情页");
  assert.ok(source.includes('variant === "strip"'), "没有移动端降级布局");
  assert.ok(source.includes("panel"), "右栏卡片没有用掘金白卡 panel");
});
