import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";

// favicon 由浏览器直接加载，拿不到页面里的 CSS 变量与 currentColor，颜色必须写死在文件里。
const ICON_PATH = new URL("../app/icon.svg", import.meta.url);

function readIcon(): string {
  assert.ok(existsSync(ICON_PATH), "app/icon.svg 不存在，Next 不会注入 favicon 的 <link>");
  return readFileSync(ICON_PATH, "utf8");
}

test("app/icon.svg 存在且是合法的 svg 根元素", () => {
  const svg = readIcon().trim();
  assert.ok(svg.startsWith("<svg"), "icon.svg 必须以 <svg 开头");
  assert.match(svg, /viewBox="0 0 32 32"/, "icon.svg 需要 32×32 的 viewBox");
});

test("app/icon.svg 不依赖 currentColor 与 CSS 变量", () => {
  const svg = readIcon();
  assert.ok(!/currentColor/i.test(svg), "icon.svg 不能使用 currentColor：独立加载时没有继承色");
  assert.ok(!/var\(--/.test(svg), "icon.svg 不能使用 var(--*)：独立加载时拿不到页面变量");
});

test("app/icon.svg 的颜色写死为十六进制", () => {
  const colors = readIcon().match(/#[0-9a-f]{3,8}\b/gi) ?? [];
  assert.ok(colors.length > 0, "icon.svg 至少要有一个写死的十六进制颜色");
});

test("页头标志与 favicon 同形：同一段 R 路径", () => {
  const path = readIcon().match(/d="([^"]+)"/)?.[1];
  assert.ok(path, "icon.svg 里没找到 path 的 d 属性");
  const header = readFileSync(new URL("../components/site-header.tsx", import.meta.url), "utf8");
  assert.ok(header.includes(path), "页头的 R 与 icon.svg 不是同一段路径，两处标志会漂移");
});
