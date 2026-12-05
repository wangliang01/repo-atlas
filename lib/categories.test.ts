import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import matter from "gray-matter";
import { DOMAINS, FORMS } from "./categories.ts";
import { repoDetailFrontmatter } from "./schema.ts";

const dir = new URL("../content/repos/", import.meta.url);
const files = readdirSync(dir).filter((file) => file.endsWith(".mdx"));

function pages() {
  return files.map((file) => {
    const raw = matter(readFileSync(new URL(file, dir), "utf8")).data as Record<string, unknown>;
    return {
      file,
      raw,
      data: repoDetailFrontmatter.parse(raw),
    };
  });
}

test("工位表：不带斜杠、不重复、没有「通用/其他」兜底词", () => {
  for (const domain of DOMAINS as readonly string[]) {
    assert.equal(domain.includes("/"), false, `工位「${domain}」带斜杠`);
    assert.ok(domain.trim().length > 0, "工位不能是空字符串");
    assert.equal(domain === "通用" || domain === "其他", false, `工位出现兜底词「${domain}」`);
  }
  assert.equal(new Set(DOMAINS).size, DOMAINS.length, "工位表有重复项");
});

test("形态表：一个标签只说一件事，不带斜杠", () => {
  for (const form of FORMS) {
    assert.equal(form.includes("/"), false, `形态「${form}」还在用斜杠复合`);
    assert.ok(form.trim().length > 0, "形态不能是空字符串");
  }
  assert.equal(new Set(FORMS).size, FORMS.length, "形态表有重复项");
});

test("全站 frontmatter 只用新两层表：没有旧分类，也没有残留 identities", () => {
  for (const { file, raw, data } of pages()) {
    assert.equal("identities" in raw, false, `${file} 还留着已撤掉的 identities 字段`);
    for (const domain of data.domains) {
      assert.ok((DOMAINS as readonly string[]).includes(domain), `${file} 的工位「${domain}」不在新表里`);
    }
    for (const form of data.forms) {
      assert.ok((FORMS as readonly string[]).includes(form), `${file} 的形态「${form}」不在新表里`);
    }
  }
});

test("15 个工位都有真实项目支撑，没有空桶", () => {
  const counts = new Map<string, number>();
  for (const { data } of pages()) {
    for (const domain of data.domains) {
      counts.set(domain, (counts.get(domain) ?? 0) + 1);
    }
  }
  for (const domain of DOMAINS) {
    const count = counts.get(domain) ?? 0;
    assert.ok(count >= 1, `工位「${domain}」是空桶（0 篇）`);
  }
});
