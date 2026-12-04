import assert from "node:assert/strict";
import { test } from "node:test";
import { RANK_BOARDS, type RankBoard } from "./rankings.ts";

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
        assert.match(item.logo, /^\/logos\/.+\.(png|svg)$/, `${item.name} 的 logo 不是本地图片`);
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
