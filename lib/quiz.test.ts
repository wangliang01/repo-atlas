import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { z } from "zod";
import {
  ALL_TOPICS,
  QUIZ_QUESTIONS,
  QUIZ_QUESTIONS_SOURCE,
  QUIZ_TOPICS,
  filterQuizQuestions,
  isCorrect,
  quizBankSchema,
  quizQuestionSchema,
  quizStats,
  topicCounts,
} from "./quiz.ts";

test("题库 12–15 道，id 唯一", () => {
  assert.ok(QUIZ_QUESTIONS.length >= 12, `只有 ${QUIZ_QUESTIONS.length} 道题`);
  assert.ok(QUIZ_QUESTIONS.length <= 15, `有 ${QUIZ_QUESTIONS.length} 道题，超过 15 道上限`);

  const ids = QUIZ_QUESTIONS.map((question) => question.id);
  assert.equal(new Set(ids).size, ids.length, "题目 id 有重复");
});

test("六类专题每题都有，不能只有 Prompt 题", () => {
  for (const topic of QUIZ_TOPICS) {
    const count = QUIZ_QUESTIONS.filter((question) => question.topic === topic).length;
    assert.ok(count > 0, `专题「${topic}」一道题都没有`);
  }
});

test("每题：选项 2–4 个、答案索引落在选项内、解析非空", () => {
  for (const question of QUIZ_QUESTIONS) {
    assert.match(question.id, /^[a-z0-9-]+$/, `${question.id} 不是 slug`);
    assert.ok(question.options.length >= 2 && question.options.length <= 4, `${question.id} 选项数不对`);
    assert.ok(question.answerIndex >= 0 && question.answerIndex < question.options.length, `${question.id} 答案越界`);
    assert.ok(question.explanation.length > 0, `${question.id} 缺解析`);
  }
});

test("至少 4 道题带模型翻车实录", () => {
  const withFailures = QUIZ_QUESTIONS.filter((question) => question.modelFailures.length > 0);
  assert.ok(withFailures.length >= 4, `只有 ${withFailures.length} 道题带模型失误记录`);
  for (const question of withFailures) {
    for (const failure of question.modelFailures) {
      assert.ok(failure.model.length > 0 && failure.behavior.length > 0, `${question.id} 的翻车记录不完整`);
    }
  }
});

test("答案不集中在同一个位置：确定性洗牌后正确项分散在多个选项", () => {
  const positions = new Set(QUIZ_QUESTIONS.map((question) => question.answerIndex));
  assert.ok(
    positions.size >= 3,
    `正确项只出现在 ${positions.size} 个位置，答案仍集中在 A 附近`,
  );
});

test("洗牌只重排选项，正确项文本保持不变", () => {
  const byId = new Map(QUIZ_QUESTIONS_SOURCE.map((question) => [question.id, question]));
  let reordered = 0;

  for (const question of QUIZ_QUESTIONS) {
    const source = byId.get(question.id);
    assert.ok(source, `${question.id} 在洗牌前题库里找不到`);

    // 选项集合不变
    assert.deepEqual(
      [...question.options].sort(),
      [...source.options].sort(),
      `${question.id} 洗牌后选项内容变了`,
    );
    // 正确项文本不变
    assert.equal(
      question.options[question.answerIndex],
      source.options[source.answerIndex],
      `${question.id} 洗牌后答案指向的文本变了`,
    );
    if (question.options.some((option, index) => option !== source.options[index])) reordered += 1;
  }

  assert.ok(reordered > 0, "所有题目的选项顺序都没变，洗牌没生效");
});

test("Schema 真的在拦：答案越界、题目数越界、id 重复都过不去", () => {
  const valid = QUIZ_QUESTIONS_SOURCE[0];
  assert.ok(valid);

  assert.throws(() => quizQuestionSchema.parse({ ...valid, answerIndex: valid.options.length }), "答案越界没拦住");
  assert.throws(() => quizQuestionSchema.parse({ ...valid, options: [] }), "空选项没拦住");
  assert.throws(() => quizBankSchema.parse([valid]), "题目数不足 12 道没拦住");

  // 12 道合法题里只放一个重复 id：错误信息要能指出是哪个 id 重复，而不是只报「校验失败」
  const twelve = Array.from({ length: 12 }, (_, index) => ({
    ...valid,
    id: `question-${index}`,
  }));
  twelve[5] = { ...twelve[5], id: twelve[0].id };

  assert.throws(
    () => quizBankSchema.parse(twelve),
    (error: unknown) => {
      assert.ok(error instanceof z.ZodError, "重复 id 没抛 ZodError");
      const messages = error.issues.map((issue) => issue.message).join("\n");
      assert.match(messages, /id 重复/);
      assert.ok(messages.includes(twelve[0].id), `错误信息里没有重复的 id：${twelve[0].id}`);
      return true;
    },
  );
});

test("专题筛选：全部 / 单专题 / 不存在的专题", () => {
  assert.deepEqual(filterQuizQuestions(QUIZ_QUESTIONS, ALL_TOPICS), QUIZ_QUESTIONS);

  const topic = QUIZ_TOPICS[0];
  const filtered = filterQuizQuestions(QUIZ_QUESTIONS, topic);
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((question) => question.topic === topic));

  assert.deepEqual(filterQuizQuestions(QUIZ_QUESTIONS, "不存在的专题"), []);
});

test("专题计数按题库全集算，合计等于总题数", () => {
  const counts = topicCounts(QUIZ_QUESTIONS);
  assert.equal(counts.reduce((sum, entry) => sum + entry.count, 0), QUIZ_QUESTIONS.length);
  assert.deepEqual(
    counts.map((entry) => entry.topic),
    QUIZ_TOPICS.filter((topic) => QUIZ_QUESTIONS.some((question) => question.topic === topic)),
  );
});

test("正确率边界：没答是 0，全对是 100，答错是 0，四舍五入到整数", () => {
  const [first, second, third] = QUIZ_QUESTIONS;
  const total = QUIZ_QUESTIONS.length;
  assert.ok(first && second && third);

  assert.deepEqual(quizStats(QUIZ_QUESTIONS, {}), { answered: 0, total, correct: 0, accuracy: 0 });

  assert.deepEqual(quizStats(QUIZ_QUESTIONS, { [first.id]: first.answerIndex }), {
    answered: 1,
    total,
    correct: 1,
    accuracy: 100,
  });

  const wrong = (first.answerIndex + 1) % first.options.length;
  assert.deepEqual(quizStats(QUIZ_QUESTIONS, { [first.id]: wrong }), {
    answered: 1,
    total,
    correct: 0,
    accuracy: 0,
  });

  // 3 答 1 对 → 33%，2 对 → 67%
  assert.equal(quizStats(QUIZ_QUESTIONS, {
    [first.id]: first.answerIndex,
    [second.id]: (second.answerIndex + 1) % second.options.length,
    [third.id]: (third.answerIndex + 1) % third.options.length,
  }).accuracy, 33);
  assert.equal(quizStats(QUIZ_QUESTIONS, {
    [first.id]: first.answerIndex,
    [second.id]: second.answerIndex,
    [third.id]: (third.answerIndex + 1) % third.options.length,
  }).accuracy, 67);
});

test("题库之外的 id 不计入统计", () => {
  assert.deepEqual(quizStats(QUIZ_QUESTIONS, { "not-a-question": 0 }), {
    answered: 0,
    total: QUIZ_QUESTIONS.length,
    correct: 0,
    accuracy: 0,
  });
});

test("判题只看答案索引，不看选项文本", () => {
  const question = QUIZ_QUESTIONS[0];
  assert.ok(question);
  assert.equal(isCorrect(question, question.answerIndex), true);
  assert.equal(isCorrect(question, (question.answerIndex + 1) % question.options.length), false);
});

test("/quiz 路由已落地", () => {
  assert.ok(existsSync(new URL("../app/quiz/page.tsx", import.meta.url)), "app/quiz/page.tsx 不存在");
});
