import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { RANK_BOARDS, type RankBoard } from "./rankings.ts";

const LOGO_DIR = new URL("../public/logos/", import.meta.url);
const logoPath = (logo: string) => new URL(`../public${logo}`, import.meta.url);
const readLogo = (logo: string) => readFileSync(logoPath(logo), "utf8");

// 外部 SVG 走 <img> 加载，拿不到 currentColor 与 CSS 变量，只能靠文件里写死的品牌色。
const HEX_COLOR = /#[0-9a-f]{3,8}\b/gi;
const isBlack = (color: string) => /^#(?:0{3}|0{6}|0{8})$/i.test(color);

// 厂商与图标的对应关系来自品牌归属，不是从数据里反推。
const MODEL_VENDOR_LOGOS: Record<string, string> = {
  Google: "/logos/gemini.svg",
  Anthropic: "/logos/claude.svg",
  Meta: "/logos/meta-ai.svg",
  Muse: "/logos/meta-ai.svg",
  Xiaomi: "/logos/xiaomi.svg",
  Qwen: "/logos/qwen.svg",
  "Moonshot AI": "/logos/kimi.svg",
  "Z.ai": "/logos/glm.svg",
};

test("榜单固定为大模型、编程语言、数据库三类，每类前 30", () => {
  assert.deepEqual(
    RANK_BOARDS.map((board) => board.key),
    ["models", "languages", "databases"],
  );
  for (const board of RANK_BOARDS) {
    assert.equal(board.items.length, 30, `${board.label} 不是前 30 名`);
  }
});

for (const board of RANK_BOARDS) {
  test(`${board.label}：名次 1 到 30、分数降序、名称不重复`, () => {
    assert.equal(board.items.length, 30, `${board.label} 不是前 30 名`);
    assert.deepEqual(
      board.items.map((item) => item.rank),
      Array.from({ length: 30 }, (_, i) => i + 1),
      `${board.label} 名次不是从 1 连续`,
    );
    for (const rawItem of board.items) {
      const item: RankBoard["items"][number] = rawItem;
      if (item.logo) {
        assert.match(item.logo, /^\/logos\/[a-z0-9-]+\.svg$/, `${item.name} 的 logo 不是本地 SVG`);
        if (board.key === "models") {
          assert.ok(item.vendor, `${item.name} 有 logo 但缺厂商名`);
        }
      }
    }
    for (let i = 1; i < board.items.length; i += 1) {
      assert.ok(
        board.items[i - 1].score >= board.items[i].score,
        `${board.label} 第 ${i} 条分数高于上一条`,
      );
    }
    assert.equal(
      new Set(board.items.map((item) => item.name)).size,
      board.items.length,
      `${board.label} 有重复名称`,
    );
  });

  test(`${board.label}：来源、口径、快照日期齐全`, () => {
    const source: RankBoard["source"] = board.source;
    assert.ok(source.name.length > 0, `${board.label} 缺来源名`);
    assert.match(source.url, /^https:\/\//, `${board.label} 来源不是 https`);
    assert.ok(source.metric.length > 0, `${board.label} 缺指标口径`);
    assert.match(source.capturedAt, /^\d{4}-\d{2}-\d{2}$/, `${board.label} 快照日期格式不对`);
    assert.equal(board.subtitle.length > 0, true, `${board.label} 缺说明`);
  });
}

test("榜单引用的每个 logo 都真实存在于 public/logos/", () => {
  for (const board of RANK_BOARDS) {
    for (const item of board.items) {
      assert.ok(item.logo, `${item.name} 缺 logo`);
      assert.ok(existsSync(logoPath(item.logo)), `${board.label} 的 ${item.name} 指向不存在的 ${item.logo}`);
    }
  }
});

test("图标目录不再残留旧位图，只保留矢量文件", () => {
  const leftovers = readdirSync(LOGO_DIR).filter((file) => !file.endsWith(".svg"));
  assert.deepEqual(leftovers, [], `public/logos/ 残留非 SVG 文件：${leftovers.join("、")}`);
});

test("所有被引用的图标都不是纯黑、也不依赖 currentColor 之类的主题变量", () => {
  const logos = [...new Set(RANK_BOARDS.flatMap((board) => board.items.map((item) => item.logo)))];
  for (const logo of logos) {
    if (!logo) continue;
    const svg = readLogo(logo);
    assert.doesNotMatch(svg, /currentColor/i, `${logo} 用 currentColor，外部 <img> 里会解析成黑色`);
    assert.doesNotMatch(svg, /var\(--/, `${logo} 用了 CSS 变量，外部 <img> 里拿不到`);
    const colors = svg.match(HEX_COLOR) ?? [];
    assert.ok(colors.length > 0, `${logo} 没有写死任何颜色，暗色主题下会隐身`);
    const visible = colors.some((color) => !isBlack(color));
    assert.ok(visible, `${logo} 只有纯黑颜色，暗色主题下会隐身`);
  }
});

test("Gemini 用官方四色渐变，不是单一紫色", () => {
  const svg = readLogo("/logos/gemini.svg");
  assert.match(svg, /<linearGradient|<radialGradient/i, "gemini.svg 没有渐变");
  const stops = svg.match(/#[0-9a-f]{6}\b/gi) ?? [];
  const hues = new Set(stops.map((color) => color.toLowerCase()));
  assert.ok(hues.size >= 4, `gemini.svg 渐变只有 ${hues.size} 种颜色，不是官方四色`);
});

test("Kimi 不再用纯黑填充", () => {
  const svg = readLogo("/logos/kimi.svg");
  const colors = svg.match(HEX_COLOR) ?? [];
  assert.ok(colors.some((color) => !isBlack(color)), "kimi.svg 仍是纯黑，暗色主题下隐身");
});

test("GLM 系列指向自己的图标，不再借用 Qwen", () => {
  const glmItems = RANK_BOARDS[0].items.filter((item) => item.name.startsWith("GLM"));
  assert.ok(glmItems.length > 0, "大模型榜单里没有 GLM 条目");
  for (const item of glmItems) {
    assert.equal(item.logo, "/logos/glm.svg", `${item.name} 没指向 GLM 自己的图标`);
  }
});

test("大模型榜单的厂商与图标一一对应，没有错配", () => {
  for (const item of RANK_BOARDS[0].items) {
    assert.ok(item.vendor, `${item.name} 缺厂商名`);
    assert.equal(
      item.logo,
      MODEL_VENDOR_LOGOS[item.vendor],
      `${item.name} 的厂商 ${item.vendor} 不该用 ${item.logo}`,
    );
  }
});
