"use client";

import { useState } from "react";
import { RailList } from "@/components/rail-list";
import { SiteShell } from "@/components/site-shell";
import {
  ALL_TOPICS,
  QUIZ_QUESTIONS,
  filterQuizQuestions,
  isCorrect,
  quizStats,
  topicCounts,
  type QuizQuestion,
} from "@/lib/quiz";

const OPTION_BASE =
  "flex w-full items-start gap-2.5 rounded-[4px] border px-3 py-2 text-left text-small transition-colors duration-150 disabled:cursor-default";

/** 判分后只有正确项和选错项保留颜色，其余退成灰，一眼能看出对错 */
function optionClass(state: "idle" | "correct" | "wrong" | "dim"): string {
  if (state === "correct") {
    return "border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200";
  }
  if (state === "wrong") {
    return "border-rose-600 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-200";
  }
  if (state === "dim") {
    return "border-line text-muted";
  }
  return "border-line text-ink/80 enabled:hover:border-accent enabled:hover:bg-accent-soft";
}

function stateOf(
  question: QuizQuestion,
  optionIndex: number,
  picked: number | undefined,
): "idle" | "correct" | "wrong" | "dim" {
  if (picked === undefined) return "idle";
  if (optionIndex === question.answerIndex) return "correct";
  if (optionIndex === picked) return "wrong";
  return "dim";
}

function QuizCard({
  question,
  index,
  picked,
  onPick,
  onRetry,
}: {
  question: QuizQuestion;
  index: number;
  picked: number | undefined;
  onPick: (optionIndex: number) => void;
  onRetry: () => void;
}) {
  const answered = picked !== undefined;
  const correct = answered && isCorrect(question, picked);

  return (
    <li className="border-b border-line px-5 py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-2 text-micro text-muted">
        <span className="tabular-nums">{String(index + 1).padStart(2, "0")}</span>
        <span aria-hidden>·</span>
        <span>{question.topic}</span>
        <span aria-hidden>·</span>
        <span>{question.difficulty}</span>
        {answered ? (
          <span className={`font-medium ${correct ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}>
            {correct ? "答对" : "答错"}
          </span>
        ) : null}
      </div>

      <p className="mt-1.5 text-body font-semibold leading-7 text-ink">{question.question}</p>

      <ul className="mt-3 space-y-2">
        {question.options.map((option, optionIndex) => (
          <li key={option}>
            <button
              type="button"
              disabled={answered}
              onClick={() => onPick(optionIndex)}
              className={`${OPTION_BASE} ${optionClass(stateOf(question, optionIndex, picked))}`}
            >
              <span aria-hidden className="mt-0.5 shrink-0 font-mono text-micro tabular-nums opacity-70">
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span>{option}</span>
            </button>
          </li>
        ))}
      </ul>

      {answered ? (
        <div className="mt-3 rounded-[4px] border-l-2 border-accent bg-surface-2 px-3 py-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-micro font-medium text-accent-ink">解析</p>
            <button
              type="button"
              onClick={onRetry}
              className="text-micro text-muted transition-colors duration-150 hover:text-accent-ink"
            >
              重做本题
            </button>
          </div>
          <p className="mt-1 text-small leading-relaxed text-ink/80">{question.explanation}</p>

          {question.modelFailures.length > 0 ? (
            <div className="mt-3 border-t border-line pt-2.5">
              <p className="text-micro font-medium text-muted">模型翻车实录</p>
              <ul className="mt-1 space-y-1">
                {question.modelFailures.map((failure) => (
                  <li key={failure.model} className="text-small leading-relaxed text-ink/80">
                    <span className="font-medium text-ink">{failure.model}</span>：{failure.behavior}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export function QuizView() {
  const [topic, setTopic] = useState<string>(ALL_TOPICS);
  // 答案只存内存：刷新即清空，不需要后端也不需要 localStorage 的迁移负担
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const questions = filterQuizQuestions(QUIZ_QUESTIONS, topic);
  const counts = topicCounts(QUIZ_QUESTIONS);
  const stats = quizStats(questions, answers);
  // 按钮清空的是全部答案，禁用态也必须按全局已答数判断，否则切到没答过的专题时
  // 明明有答案却点不动，切到答过的专题又看不出影响
  const answeredTotal = quizStats(QUIZ_QUESTIONS, answers).answered;

  const pick = (questionId: string, optionIndex: number) => {
    setAnswers((current) => ({ ...current, [questionId]: optionIndex }));
  };

  const retry = (questionId: string) => {
    setAnswers((current) => {
      const next = { ...current };
      delete next[questionId];
      return next;
    });
  };

  return (
    <SiteShell
      left={
        <div>
          <RailList
            title="专题"
            items={[
              {
                label: ALL_TOPICS,
                count: QUIZ_QUESTIONS.length,
                pressed: topic === ALL_TOPICS,
                onSelect: () => setTopic(ALL_TOPICS),
              },
              ...counts.map((entry) => ({
                label: entry.topic,
                count: entry.count,
                pressed: topic === entry.topic,
                onSelect: () => setTopic(entry.topic),
              })),
            ]}
          />

          <section
            aria-label="答题进度"
            className="mx-3 mb-3 mt-2 rounded-[4px] border border-line bg-surface-2 px-3 py-2.5"
          >
            <p className="text-micro text-muted">已答</p>
            <p className="mt-0.5 text-h1 font-semibold tabular-nums leading-tight text-ink">
              {stats.answered}
              <span className="text-small font-normal text-muted"> / {stats.total}</span>
            </p>
            <p aria-live="polite" className="mt-1 text-small text-muted">
              正确率 <span className="font-medium tabular-nums text-accent-ink">{stats.accuracy}%</span>
            </p>
            <p className="text-micro text-muted tabular-nums">答对 {stats.correct} 题</p>
          </section>
        </div>
      }
    >
      <div className="sticky top-[60px] z-30 flex items-center gap-4 rounded-t-[4px] border-b border-line bg-surface/95 px-5 backdrop-blur">
        <p className="py-3 text-small font-medium text-ink">
          {topic === ALL_TOPICS ? "全部题目" : topic}
        </p>
        <button
          type="button"
          disabled={answeredTotal === 0}
          onClick={() => setAnswers({})}
          className="text-micro text-muted transition-colors duration-150 enabled:hover:text-accent-ink disabled:opacity-50"
        >
          清空全部
        </button>
        <p className="ml-auto text-micro text-muted tabular-nums">{questions.length} 题</p>
      </div>

      <p className="border-b border-line px-5 py-2.5 text-micro text-muted">
        点选即判分，答完原地展开原理解析；有记录的题会附上主流模型踩过的坑。
      </p>

      <ol>
        {questions.map((question, index) => (
          <QuizCard
            key={question.id}
            question={question}
            index={index}
            picked={answers[question.id]}
            onPick={(optionIndex) => pick(question.id, optionIndex)}
            onRetry={() => retry(question.id)}
          />
        ))}
      </ol>
    </SiteShell>
  );
}
