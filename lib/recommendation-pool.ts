/**
 * 推荐池：构建期在服务端把「全部精选详情 + 最新快照的 star 数」压成
 * 客户端组件能直接消费的轻量数组。只读一次内容，不在浏览器里碰 fs。
 */
import { getPicksSnapshot } from "./content.ts";
import { getAllRepoDetails } from "./repo-detail.ts";
import type { RecommendationItem } from "./recommendations.ts";

export function getRecommendationPool(): RecommendationItem[] {
  const snapshot = getPicksSnapshot();
  const starsByRepo = new Map(
    (snapshot?.entries ?? []).map((entry) => [entry.repo.toLowerCase(), entry.stars]),
  );

  return getAllRepoDetails().map((detail) => {
    const repo = detail.data.repo;
    return {
      slug: detail.slug,
      name: repo.split("/")[1] ?? repo,
      summary: detail.data.summary,
      stars: starsByRepo.get(repo.toLowerCase()),
    };
  });
}
