import Link from "next/link";
import { NotFoundSearch } from "@/components/not-found-search";
import { buildSearchIndex } from "@/lib/search-index";

export default function NotFound() {
  const searchIndex = buildSearchIndex({ includeBody: false });
  return (
    <div className="wrap py-4 md:py-5">
      <div className="panel px-6 py-16 md:py-24">
        <p className="text-micro text-muted">404</p>
        <h1 className="mt-2 max-w-[var(--measure)] text-h1 font-semibold text-ink">
          这条路径没有对应内容。
        </h1>
        <p className="mt-2 text-small text-muted">可能是链接过期了，也可能是这个条目还没写。</p>

        <Link
          href="/"
          className="mt-6 inline-block rounded-[4px] bg-accent-fill px-4 py-2 text-small text-white transition-opacity duration-150 hover:opacity-90"
        >
          返回首页
        </Link>

        <NotFoundSearch entries={searchIndex} />
      </div>
    </div>
  );
}
