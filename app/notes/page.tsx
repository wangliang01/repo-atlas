import type { Metadata } from "next";
import { NoteCard } from "@/components/note-card";
import { ProfileCard } from "@/components/profile-card";
import { RailList } from "@/components/rail-list";
import { RecommendedPicks } from "@/components/recommended-picks";
import { ShellStrip, SiteShell } from "@/components/site-shell";
import { getAllNotes, getSiteCounts, groupNotesByKind } from "@/lib/content";
import { PROFILE } from "@/lib/profile";
import { getRecommendationPool } from "@/lib/recommendation-pool";

export const metadata: Metadata = {
  title: "笔记 | Repo Atlas",
  description: "关于源码、架构与重建的记录，包括还没搞懂的部分。",
};

export default function NotesPage() {
  const notes = getAllNotes();
  const { updatedAt } = getSiteCounts();
  const groups = groupNotesByKind(notes);
  const pool = getRecommendationPool();

  return (
    <div className="wrap py-4 md:py-5">
      {/* 顶部大横幅会占掉首屏，标题留给读屏与搜索引擎，视觉上直接进笔记流 */}
      <h1 className="sr-only">写下来的东西</h1>

      {notes.length === 0 ? (
        <p className="panel px-5 py-10 text-small text-muted">还没有笔记。</p>
      ) : (
        <SiteShell
          left={
            <RailList
              title="类型"
              // 手机上竖排会把「工具 1」压在正文的「工具」标题上方，同一句话读两遍
              className="max-md:hidden"
              items={groups.map((group) => ({
                label: group.label,
                count: group.notes.length,
                href: `#kind-${group.kind}`,
              }))}
            />
          }
          right={
            <div className="space-y-3">
              <ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="rail" />
              <RecommendedPicks variant="rail" pool={pool} />
            </div>
          }
        >
          {groups.map((group) => (
            <section key={group.kind} id={`kind-${group.kind}`} className="scroll-mt-20">
              <h2 className="border-b border-line px-5 py-3 text-h2 font-semibold text-ink">
                {group.label}
              </h2>
              <ul>
                {group.notes.map((note) => (
                  <NoteCard key={note.slug} note={note} />
                ))}
              </ul>
            </section>
          ))}

          <ShellStrip>
            <ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="strip" />
            <RecommendedPicks variant="strip" pool={pool} />
          </ShellStrip>
        </SiteShell>
      )}
    </div>
  );
}
