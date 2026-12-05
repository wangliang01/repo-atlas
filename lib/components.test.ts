import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), "utf8");
const has = (p: string) => existsSync(new URL(p, root));

test("列表行：标题 16px 600 + 13px 描述 + 12px meta，三种行共用一套字号", () => {
  for (const file of ["components/pick-row.tsx", "components/note-card.tsx"]) {
    assert.ok(has(file), `${file} 不存在`);
    const row = read(file);
    assert.ok(row.includes("text-body font-semibold"), `${file} 标题不是 16px 600`);
    assert.ok(row.includes("text-small"), `${file} 描述没用 13px 档`);
    assert.ok(row.includes("text-micro"), `${file} 元信息没用 12px 档`);
    assert.equal(row.includes("font-serif"), false, `${file} 还在用衬线`);
    assert.equal(row.includes("border border-line"), false, `${file} 还是旧的外框卡片写法`);
  }
});

test("精选行摘要单行截断：两行会让行高 114/135 混排", () => {
  // 实测过：1440 下摘要两行时，有长描述的行走 135、短描述走 114，列表一眼看过去不齐。
  // 只锁精选行——笔记卡是另一套内容，不跟着改。
  const row = read("components/pick-row.tsx");
  assert.ok(row.includes("line-clamp-1"), "精选行摘要没有单行截断");
  assert.equal(row.includes("line-clamp-2"), false, "精选行摘要还在两行截断");
});

test("精选行标题单行截断：截断在内层 span，Link 保持可溢出", () => {
  // 长项目名在 335px 下折两行会把行高从 111 顶到 135，列表一眼看不齐。
  // 但 line-clamp 自带 overflow-hidden，加在 Link 上会裁掉铺满整卡的 after，
  // 整行点击失效——所以截断必须落在内层 span 上。
  const row = read("components/pick-row.tsx");
  assert.ok(/<span className="line-clamp-1">\{entry\.name\}<\/span>/.test(row), "标题没有内层单行截断");
  const link = row.match(/<Link[\s\S]*?>/)?.[0] ?? "";
  assert.ok(link.length > 0, "找不到标题 Link 开标签");
  assert.equal(link.includes("line-clamp"), false, `截断加在了 Link 上，会裁掉 after：${link}`);
  assert.ok(link.includes("after:absolute") && link.includes("after:inset-0"), "整行点击伪元素没了");
});

test("精选行是独立白卡：去掉行间分隔线，整行点击伪元素仍在", () => {
  // 表格流是「一整块白卡 + 行间 1px 线」；卡片流是每行自己一张卡。
  // 只查 li 的开标签，注释里提到这些词是为了解释为什么不用。
  const row = read("components/pick-row.tsx");
  const li = row.match(/<li[^>]*>/)?.[0] ?? "";
  assert.ok(li.length > 0, "找不到精选行的 li 开标签");
  assert.equal(li.includes("border-b"), false, `精选行还挂着分隔线：${li}`);
  assert.equal(li.includes("last:border-b-0"), false, `精选行还在靠 last: 去尾线：${li}`);
  assert.ok(li.includes("rounded"), "精选行不是圆角卡片");
  assert.ok(li.includes("bg-surface"), "精选行没有卡片底色");
  // 整行可点是 li 相对定位 + 链接 after 铺满，卡片化不能丢
  assert.ok(li.includes("relative"), "精选行没有 relative，整行点击伪元素会失效");
  assert.ok(row.includes("after:absolute") && row.includes("after:inset-0"), "整行点击伪元素没了");
});

test("首页卡片流：列表有纵向间隙，吸顶筛选条也是独立卡片", () => {
  const view = read("components/picks-view.tsx");
  // 裸 ul 改成带纵向间距的列表，间隙取 8px 级
  assert.ok(/<ul[^>]*space-y-2/.test(view), "首页列表没有卡片间纵向间隙");
  // 筛选条从「贴顶白条 + 下边框」改成独立白卡，sticky 与吸附偏移不变
  const bar = view.match(/<div className="sticky top-\[60px\][^"]*"/)?.[0] ?? "";
  assert.ok(bar.length > 0, "找不到吸顶筛选条");
  assert.equal(bar.includes("border-b"), false, `筛选条还挂着下边框：${bar}`);
  assert.ok(bar.includes("panel") || bar.includes("bg-surface"), "筛选条不是白卡");
  assert.ok(bar.includes("rounded"), "筛选条没有圆角");
});

test("区块标题组件：标题 + 可选的右侧动作", () => {
  assert.ok(has("components/section-head.tsx"), "components/section-head.tsx 不存在");
  const head = read("components/section-head.tsx");
  assert.ok(head.includes("h2"), "没有二级标题");
  assert.ok(head.includes("action"), "没有右侧动作入口");
});

test("首页组装：只有一个精选 feed，不再拼个人信息和笔记", () => {
  const page = read("app/page.tsx");
  assert.ok(page.includes("PicksView"), "首页缺精选 feed");
  assert.equal(page.includes("IdentityCard"), false, "首页还挂着身份卡");
  assert.equal(page.includes("RepoRow"), false, "首页还挂着最近在写的列表");
  assert.equal(page.includes("本期"), false, "首页还在用「本期」这个说法");
});

test("正文插图：img 有懒加载和宽度约束，图注组件已注册", () => {
  const prose = read("components/prose.tsx");
  assert.ok(prose.includes('loading="lazy"'), "img 没有懒加载，长文会一次性拉全部图");
  assert.ok(prose.includes("w-full"), "img 没有宽度约束，2 倍图会撑破 720px 正文");

  assert.ok(has("components/figure.tsx"), "components/figure.tsx 不存在");
  const figure = read("components/figure.tsx");
  assert.ok(figure.includes("figcaption"), "图注组件没有 figcaption");
  assert.ok(figure.includes("caption"), "图注组件没有 caption 入参");

  // MDX 里的 <Figure> 靠 components 映射解析，漏了会渲染成未知标签
  const page = read("app/notes/[slug]/page.tsx");
  assert.ok(page.includes("Figure"), "笔记页没注册 Figure");
});
