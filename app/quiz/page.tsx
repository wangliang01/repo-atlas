import type { Metadata } from "next";
import { QuizView } from "@/components/quiz-view";

export const metadata: Metadata = {
  title: "AI 工程测验 | Repo Atlas",
  description: "AI 工程实战题：提示工程、Agent、RAG、上下文缓存、结构化输出与评测，点选即判分。",
};

export default function QuizPage() {
  return (
    <div data-container="narrow" className="wrap py-4 md:py-5">
      <h1 className="sr-only">AI 工程测验</h1>
      <QuizView />
    </div>
  );
}
