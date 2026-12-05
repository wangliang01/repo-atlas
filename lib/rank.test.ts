import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { changeTone, DB_CATEGORIES, filterDbsByCategory, getRankDbs, getRankLangs, getRankModels } from "./rank.ts";

test("三个榜单文件都存在且通过 schema", () => {
  for (const file of ["models.json", "langs.json", "dbs.json"]) {
    assert.ok(existsSync(new URL(`../content/rank/${file}`, import.meta.url)), `缺 ${file}`);
  }
  const models = getRankModels();
  const langs = getRankLangs();
  const dbs = getRankDbs();
  assert.ok(models.list.length >= 50, "模型榜太短，解析可能丢了数据");
  assert.ok(langs.list.length >= 20, "语言榜太短");
  assert.ok(dbs.list.length >= 100, "数据库榜太短");
});

test("模型榜按智能指数倒序，名次第一的分最高", () => {
  const scores = getRankModels().list.map((model) => model.intelligenceIndex);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a), "模型榜没有按智能指数倒序");
  assert.ok(scores[0] > scores.at(-1)!, "榜首与榜尾分数倒挂");
});

test("语言榜名次连续，份额带百分号", () => {
  const langs = getRankLangs().list;
  assert.deepEqual(
    langs.map((lang) => lang.rank),
    langs.map((_, index) => index + 1),
    "语言榜名次不连续",
  );
  for (const lang of langs) {
    assert.match(lang.rating, /^\d+(\.\d+)?%$/, `${lang.name} 的份额格式不对`);
  }
});

test("数据库榜名次单调不降且从 1 开始，子榜筛选只留对应模型", () => {
  const dbs = getRankDbs().list;
  assert.equal(dbs[0].rank, 1, "榜首名次不是 1");
  for (let i = 0; i < dbs.length - 1; i++) {
    assert.ok(dbs[i + 1].rank >= dbs[i].rank, `第 ${i} 行名次倒挂`);
  }
  const vector = filterDbsByCategory(dbs, "Vector");
  assert.ok(vector.length > 0 && vector.length < dbs.length, "向量子榜要么为空要么没筛");
  for (const db of vector) {
    assert.match(db.models, /vector/i, `${db.name} 不该出现在向量子榜`);
  }
  assert.equal(filterDbsByCategory(dbs, null).length, dbs.length, "全部不该筛掉任何行");
});

test("DB_CATEGORIES 的 match 都能命中数据", () => {
  const dbs = getRankDbs().list;
  for (const category of DB_CATEGORIES) {
    if (!category.match) continue;
    assert.ok(
      filterDbsByCategory(dbs, category.match).length > 0,
      `子榜「${category.label}」(${category.match}) 没有命中，match 词可能过期`,
    );
  }
});

test("变化值的正负色调", () => {
  assert.equal(changeTone("+1.80%")?.up, true);
  assert.equal(changeTone("-2.51%")?.up, false);
  assert.equal(changeTone("-23.64")?.up, false);
  assert.equal(changeTone(null), null);
  assert.equal(changeTone("")?.up ?? null, null);
});

test("榜单页存在，导航有入口，数据源写在页面上", () => {
  assert.ok(existsSync(new URL("../app/rank/page.tsx", import.meta.url)), "缺 /rank 页面");
  const view = readFileSync(new URL("../components/rank-view.tsx", import.meta.url), "utf8");
  for (const part of ["一手源", "智能指数", "TIOBE", "DB-Engines"]) {
    assert.ok(view.includes(part), `榜单页缺 ${part} 说明`);
  }
});
