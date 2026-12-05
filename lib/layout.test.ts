import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CONTAINER,
  CONTAINER_NARROW,
  MD,
  PADDING,
  XL,
  feedWidth,
} from "./layout.ts";

const shell = readFileSync(new URL("../components/site-shell.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("栅格：className 里的字面量和 lib/layout.ts 的数字一致", () => {
  assert.ok(
    shell.includes(`md:grid-cols-[${MD.left}px_minmax(0,1fr)]`),
    `md 模板和 MD.left=${MD.left} 对不上`,
  );
  assert.ok(
    shell.includes(`xl:grid-cols-[${XL.left}px_minmax(0,1fr)_${XL.right}px]`),
    `xl 模板和 XL=${XL.left}/${XL.right} 对不上`,
  );
  // gap-5 = 20px，跟掘金的列间距一致
  assert.equal(MD.gap, 20);
  assert.equal(XL.gap, 20);
  assert.ok(shell.includes("md:gap-5"), "md 间距类和常量对不上");
});

test("容器两档：有右栏 1248、无右栏 968，都写进样式表", () => {
  assert.equal(CONTAINER, 1248);
  assert.equal(CONTAINER_NARROW, 968);
  assert.match(css, /--container:\s*1248px/, "缺少 --container: 1248px");
  assert.match(css, /--container-narrow:\s*968px/, "缺少 --container-narrow: 968px");
});

// 旧断言是「xl 672、md 776」：那时容器单一 1200、中栏随视口伸缩。
// 新设计把中栏定死 720，于是 672→720、776→720；768 的 520 与 375 的 335 不变。
test("中栏恒 720：xl 有/无右栏、md 都是 720，768 仍是 520，375 仍是 335", () => {
  assert.equal(feedWidth(1440, "xl", true), 720);
  assert.equal(feedWidth(1280, "xl", true), 720);
  assert.equal(feedWidth(1440, "xl", false), 720);
  assert.equal(feedWidth(1280, "xl", false), 720);
  assert.equal(feedWidth(1024, "md"), 720);
  assert.equal(feedWidth(768, "md"), 520);
  assert.equal(feedWidth(375, "sm"), 335);
});

test("三栏之和等于 1248 内容宽，两栏之和等于 968 内容宽", () => {
  assert.equal(
    XL.left + XL.right + XL.gap * 2 + feedWidth(1280, "xl", true),
    CONTAINER - PADDING * 2,
  );
  assert.equal(
    XL.left + XL.gap + feedWidth(1280, "xl", false),
    CONTAINER_NARROW - PADDING * 2,
  );
});

test("两栏档 feed 不低于 520：再窄精选行就会溢出", () => {
  for (const viewport of [768, 900, 1024, 1279]) {
    assert.ok(feedWidth(viewport, "md") >= 520, `${viewport}px 下 feed 只有 ${feedWidth(viewport, "md")}px`);
  }
});

test("sticky 的 aside 不能 self-start，否则收缩后没有行程，滚动时跟着走", () => {
  assert.ok(shell.includes("md:sticky") || shell.includes("sticky"), "aside 没有 sticky");
  assert.ok(shell.includes("top-[76px]"), "sticky 偏移不是 header 60 + 16");
  // 实测过：加 self-start 后 railTop 滚到 -351，sticky 完全失效。
  // 只查开标签，注释里写这个词是为了解释为什么不能用它。
  const tags = shell.match(/<aside[^>]*>/g) ?? [];
  assert.ok(tags.length >= 2, `aside 数量不对：${tags.length}`);
  for (const tag of tags) {
    assert.equal(tag.includes("self-start"), false, `aside 上有 self-start：${tag}`);
  }
});

test("左栏和 feed 是白卡片面板，右栏在 xl 以下隐藏", () => {
  assert.ok(shell.includes("panel"), "没有用 .panel 白卡片");
  assert.ok(shell.includes("hidden") && shell.includes("xl:block"), "右栏没有 xl 以下隐藏");
  assert.ok(shell.includes("ShellStrip") && shell.includes("xl:hidden"), "缺 ShellStrip 降级");
});

test("feed 面板不能 overflow-hidden：它会变成 sticky 的包含块", () => {
  // 实测过：加了 overflow-hidden 后，精选顶部 top-[60px] 的筛选行按面板顶算，
  // 被推下去 60px 盖住第一行（barTop 248 vs firstLi 234）。
  const tag = shell.match(/<div data-shell-feed[^>]*>/)?.[0] ?? "";
  assert.ok(tag.length > 0, "找不到 feed 面板的开标签");
  assert.equal(tag.includes("overflow-hidden"), false, "feed 面板又加了 overflow-hidden");
});

test("窄容器页用 data-container 标记，页头页脚靠 :has() 一起收窄", () => {
  assert.match(css, /body:has\(\[data-container="narrow"\]\)\s+\.wrap/, "缺窄容器收窄规则");
  const home = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const quiz = readFileSync(new URL("../app/quiz/page.tsx", import.meta.url), "utf8");
  assert.equal(home.includes('data-container="narrow"'), false, "首页已放宽到 1248，不再标窄容器");
  assert.ok(quiz.includes('data-container="narrow"'), "测验页没标窄容器");
});

test("宽页在 md 档回落到 968：右栏已隐藏，容器不能还按 1248 撑满", () => {
  // 实测过：只有 narrow 页收窄时，1024 下榜单页容器撑满成 1009、中栏 761，
  // 与 feedWidth(1024,"md")===720 对不上。md 档必须同样用 968。
  // 断点必须和 Tailwind 的 xl 同源（80rem），不能写 1279px：默认字号不是 16px
  // 时两者会错开，容器停在 1248 但只有两栏，中栏被撑到 1000。
  assert.match(
    css,
    /@media\s*not\s+all\s+and\s*\(min-width:\s*80rem\)\s*\{[\s\S]*?\.wrap\s*\{[\s\S]*?max-width:\s*var\(--container-narrow\)/,
    "缺 md 档宽页回落 968 的规则，或断点不是与 xl 同源的 80rem",
  );
  assert.equal(/max-width:\s*1279px/.test(css), false, "回落断点又写回了像素值");
  // 1279 是 xl（1280）的下沿，两档在此交接
  assert.equal(feedWidth(1279, "md"), 720);
});

test("中栏外观开关：默认白卡面板，只有首页传裸容器", () => {
  // 榜单是表格、笔记是分组列表、测验是题卡列表，都不做卡片流，默认必须还是白卡。
  const panel = shell.match(/FEED_PANEL_CLASS\s*=\s*"([^"]*)"/)?.[1] ?? "";
  assert.ok(panel.includes("panel"), "默认中栏不是白卡面板");
  // 首页把这一层白卡让给每一行自己，裸容器不能再套 panel，否则白卡套白卡。
  const bare = shell.match(/FEED_BARE_CLASS\s*=\s*"([^"]*)"/)?.[1] ?? "";
  assert.ok(bare.length > 0, "缺裸容器常量");
  assert.equal(bare.includes("panel"), false, `裸容器还带着白卡面板：${bare}`);

  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.ok(read("components/picks-view.tsx").includes('feed="bare"'), "首页没给壳层传裸容器");
  for (const page of [
    "components/ranking-page-shell.tsx",
    "app/notes/page.tsx",
    "components/quiz-view.tsx",
  ]) {
    assert.equal(read(page).includes('feed="bare"'), false, `${page} 不该传裸容器`);
  }
});
