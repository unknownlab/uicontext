import type * as Native from "@effect/ui-native/Native"
import { StatusBadge, type StatusBadgeOptions } from "../StatusBadge.ts"

/** Only live status lines should announce changes, not every cell in a table. */
export const DesktopStatus = <M>(h: Native.H<M>, options: StatusBadgeOptions & { readonly live?: boolean }) =>
	StatusBadge(h, options).style({ minWidth: 0, flexShrink: 1 }).prop("role", options.live ? "status" : undefined)
		.prop("accessibilityLiveRegion", options.live ? "polite" : "none")
