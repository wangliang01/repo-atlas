import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/code-block";
import { Figure } from "@/components/figure";
import { Prose, proseComponents } from "@/components/prose";
import { RecommendedPicks } from "@/components/recommended-picks";
import { Toc } from "@/components/toc";
import { getAllNotes, getNote } from "@/lib/content";
import { formatDate } from "@/lib/date";
import { preprocessCode } from "@/lib/highlight";
import { NOTE_KIND_LABEL } from "@/lib/labels";
import { UNRESOLVED_HEADING, extractHeadings, parseNoteSections, readingTimeOf, slugify } from "@/lib/mdx";
import { PROFILE, visibleProfileFields } from "@/lib/profile";
import { getRecommendationPool } from "@/lib/recommendation-pool";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
const components = { ...proseComponents, CodeBlock, Figure };
// 表格是 GFM 语法，不加这个插件 remark 会把 | 当普通文本
const mdxOptions = { mdxOptions: { remarkPlugins: [remarkGfm] } };

export function generateStaticParams() {
  return getAllNotes().map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) return { title: "笔记不存在 | Repo Atlas" };
  return { title: `${note.data.title} | Repo Atlas`, description: note.data.summary };
}

export default async function NotePage({ params }: PageProps) {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) notFound();

  const { data, body } = note;
  const { main, unresolved } = parseNoteSections(body);
  const [mainSource, unresolvedSource] = await Promise.all([
    preprocessCode(main),
    preprocessCode(unresolved),
  ]);
  const headings = extractHeadings(body);
  const author = visibleProfileFields(PROFILE);
  const pool = getRecommendationPool();

  return (
    <article className="wrap py-4 md:py-5">
      <div className="panel px-5 py-6 md:px-8 md:py-8">
        <header>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <nav aria-label="面包屑" className="min-w-0 text-micro text-muted">
              <Link href="/notes" className="transition-colors duration-150 hover:text-accent-ink">
                笔记
              </Link>
              <span aria-hidden="true" className="mx-2 text-line">/</span>
              <span>{data.title}</span>
            </nav>
            <span className="shrink-0 rounded-[4px] bg-accent-soft px-2 py-0.5 text-micro font-medium text-accent-ink">
              {NOTE_KIND_LABEL[data.kind]}
            </span>
          </div>

          {/* 正文 h2 已经是 22px，标题停在 24 就只差 2px，层次塌掉；用 display 档拉开到 28 */}
          <h1 className="mt-4 text-balance text-display font-semibold tracking-tight text-ink">
            {data.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-micro text-muted">
            <span className="flex items-center gap-2">
              {author.avatar ? (
                <Image
                  src={author.avatar}
                  alt={author.name ? `${author.name} 的头像` : "头像"}
                  width={24}
                  height={24}
                  className="size-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-micro font-semibold text-accent-ink"
                >
                  {author.name?.slice(0, 1) ?? "R"}
                </span>
              )}
              <span className="text-ink/70">{author.name ?? "Repo Atlas"}</span>
            </span>
            <time dateTime={formatDate(data.publishedAt).replace(/\./g, "-")} className="tabular-nums">
              {formatDate(data.publishedAt)}
            </time>
            <span>约 {readingTimeOf(body)} 分钟</span>
          </div>

          {/* 摘要升级成导语：左侧主色强调条 + 柔底色，和正文区分开 */}
          <p className="mt-6 max-w-[var(--measure)] border-l-4 border-accent bg-accent-soft px-4 py-3 text-body text-ink/80">
            {data.summary}
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,720px)_1fr]">
          <div className="min-w-0">
            <Prose>
              <MDXRemote source={mainSource} components={components} options={mdxOptions} />
            </Prose>

            <section className="mt-12 border-t border-line pt-6">
              <h2 id={slugify(UNRESOLVED_HEADING)}
                className="mb-2.5 scroll-mt-24 border-b border-line pb-3 text-prose-h2 font-bold text-ink">
                {UNRESOLVED_HEADING}
              </h2>
              <div className="mt-4">
                <Prose>
                  <MDXRemote source={unresolvedSource} components={components} options={mdxOptions} />
                </Prose>
              </div>
            </section>
          </div>

          <aside className="hidden min-w-0 xl:block">
            {/* 目录本身也 sticky，两处同时吸顶会把推荐卡夹在中间看不见；
                改为整栏限高、栏内滚动，目录跟着一起滚，推荐卡始终可达 */}
            <div className="sticky top-20 max-h-[calc(100vh-5rem)] space-y-4 overflow-y-auto [&>nav]:static">
              <Toc items={headings} />
              <RecommendedPicks variant="rail" pool={pool} />
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
