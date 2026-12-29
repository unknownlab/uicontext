import type * as Native from "@effect/ui-native/Native"
import { Skeleton, SkeletonList, type SkeletonListOptions, type SkeletonOptions } from "../Skeleton.ts"
import { desktop } from "../tokens.ts"

export const DesktopSkeleton = <M>(h: Native.H<M>, options: SkeletonOptions = {}) =>
	Skeleton(h, { ...options, text: options.text ?? "sm" })

/** Fill only the visible page when a pane supplies a height, not the entire pending result. */
export const DesktopSkeletonList = <M>(h: Native.H<M>, options: SkeletonListOptions & { readonly paneHeight?: number }) => {
	const rows = options.paneHeight === undefined || !Number.isFinite(options.paneHeight) ? 6 : Math.max(1, Math.ceil(options.paneHeight / desktop.row))
	return SkeletonList(h, { ...options, shape: options.shape ?? "rows", count: options.count ?? rows })
}
