import type * as Native from "@effect/ui-native/Native"
import { Badge, type BadgeOptions } from "../Badge.ts"

/** A narrow column may shrink the pill but not its accessible name. */
export const DesktopBadge = <M>(h: Native.H<M>, options: BadgeOptions) =>
	Badge(h, { ...options, size: options.size ?? "sm" }).style({ maxWidth: "100%", flexShrink: 1 }).prop("accessibilityLabel", options.label)
