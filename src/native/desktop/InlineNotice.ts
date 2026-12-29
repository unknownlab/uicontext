import type * as Native from "@effect/ui-native/Native"
import { InlineNotice, type InlineNoticeOptions } from "../InlineNotice.ts"

/** Leave room for an adjacent editor or retry action in a horizontal field row. */
export const DesktopInlineNotice = <M, R = never>(h: Native.H<M>, options: InlineNoticeOptions<M, R>) =>
	InlineNotice(h, { ...options, size: options.size ?? "sm" }).style({ minWidth: 0, flexShrink: 1, flexWrap: "wrap" })
