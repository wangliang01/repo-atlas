export const PADDING = 24;
export const PADDING_MOBILE = 20;

/** 有右栏的页面（榜单、笔记）：24 + 180 + 20 + 720 + 20 + 260 + 24 */
export const CONTAINER = 1248;
/** 没有右栏的页面（首页、测验）：24 + 180 + 20 + 720 + 24 */
export const CONTAINER_NARROW = 968;

/** 掘金改版实测：左 180 / 右 260 / 列间距 20 */
export const XL = { left: 180, right: 260, gap: 20 } as const;
export const MD = { left: 180, gap: 20 } as const;

export type ShellBreakpoint = "sm" | "md" | "xl";

/**
 * 中栏恒 720。容器分两档：只有 xl 且真有右栏时才用 1248，其余一律 968——
 * 右栏在 xl 以下本来就隐藏，容器再宽只会把中栏拉长，破坏定宽。
 */
export function feedWidth(
  viewport: number,
  breakpoint: ShellBreakpoint,
  hasRight = false,
): number {
  const padding = viewport >= 768 ? PADDING : PADDING_MOBILE;
  const threeColumn = breakpoint === "xl" && hasRight;
  const container = threeColumn ? CONTAINER : CONTAINER_NARROW;
  const content = Math.min(viewport, container) - padding * 2;
  if (threeColumn) return content - XL.left - XL.right - XL.gap * 2;
  if (breakpoint === "md") return content - MD.left - MD.gap;
  if (breakpoint === "xl") return content - XL.left - XL.gap;
  return content;
}
