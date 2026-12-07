import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

/**
 * MDX 正文里的裸尖括号 / 裸花括号会被当成 JSX 标签或表达式：
 * 2026-12 的 `<version>`、`{en,ko}` 就是这样让 24 篇详情页构建失败。
 * 规则：字面量必须包进反引号。这里做零依赖静态扫描，构建前就能拦住同类事故。
 */
const TAG = /<([a-z][a-z0-9-]*)>/g;
const BRACE = /\{[a-zA-Z_][\w-]*(?:\s*,\s*[a-zA-Z_][\w-]*)*\}/g;
// 正文里可以合法裸写的 HTML 标签；组件按大写开头（如 <Figure>），不会进入此正则
const ALLOWED_TAGS = new Set(
  "br hr img a code pre kbd sub sup em strong b i mark small del ins details summary span div p style svg path circle rect line text title desc g table thead tbody tr th td ul ol li figure figcaption blockquote".split(
    " ",
  ),
);

/** 去掉围栏代码块与行内代码，只留下真正会被 MDX 解析的正文 */
export function mdxProse(source: string): string {
  const kept: string[] = [];
  let fence = "";
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trimStart();
    if (!fence && (trimmed.startsWith("```") || trimmed.startsWith("~~~"))) {
      fence = trimmed.slice(0, 3);
      continue;
    }
    if (fence) {
      if (trimmed.startsWith(fence)) fence = "";
      continue;
    }
    kept.push(line.replace(/`[^`]*`/g, " "));
  }
  return kept.join("\n");
}

function findBare(source: string): string[] {
  const prose = mdxProse(source);
  const hits: string[] = [];
  for (const match of prose.matchAll(TAG)) {
    if (!ALLOWED_TAGS.has(match[1])) hits.push(match[0]);
  }
  for (const match of prose.matchAll(BRACE)) hits.push(match[0]);
  return hits;
}

function walk(dir: URL): URL[] {
  const files: URL[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const child = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
    if (entry.isDirectory()) files.push(...walk(child));
    else if (entry.name.endsWith(".mdx")) files.push(child);
  }
  return files;
}

test("扫描器能识别裸标签与裸表达式，且不误伤代码块和行内代码", () => {
  assert.deepEqual(findBare("README 里的 <version> 字段"), ["<version>"]);
  assert.deepEqual(findBare("支持 {en,ko} 两种语言"), ["{en,ko}"]);
  assert.deepEqual(findBare("行内代码 `<version>` 与 `{en,ko}` 是安全的"), []);
  assert.deepEqual(findBare("```bash\nrun --out <run> --id <id>\n```"), []);
  assert.deepEqual(findBare("正文里的 <span> 与 <Figure> 是合法 JSX"), []);
});

test("真实 content 的正文没有裸标签或裸表达式", () => {
  for (const file of walk(new URL("../content/", import.meta.url))) {
    const hits = findBare(readFileSync(file, "utf8"));
    assert.deepEqual(
      hits,
      [],
      `${file.pathname} 正文里出现裸写 ${hits.join(" ")}，必须包进反引号，否则 MDX 构建失败`,
    );
  }
});
