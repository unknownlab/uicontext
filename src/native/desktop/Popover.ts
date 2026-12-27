import type * as Native from "@effect/ui-native/Native"
import { sheetLabels } from "../../locale/en/sheet.ts"
import { labels } from "../../locale/labels.ts"
import type { PopoverOptions } from "../Popover.ts"
import { themeOf } from "../Theme.ts"
import { overlay } from "./Overlay.ts"

export { DesktopTrigger } from "./Overlay.ts"
const { t } = labels(sheetLabels)

/** Both rectangles are in the containing pane's coordinates. Flip toward the larger space
 * when the preferred side won't fit. Clamp horizontally after a resize. */
export function popoverPlacement(anchor: Native.Rect, pane: { readonly width: number; readonly height: number },
	width: number, gap: number, side: "top" | "bottom", align: "left" | "right") {
	const above = Math.max(0, anchor.y - gap)
	const below = Math.max(0, pane.height - anchor.y - anchor.height - gap)
	const top = side === "top" ? above >= width / 2 || above >= below : below < width / 2 && above > below
	const left = align === "left" ? anchor.x : anchor.x + anchor.width - width
	return { left: Math.max(0, Math.min(left, pane.width - width)), width: Math.min(width, pane.width),
		...(top ? { bottom: pane.height - above, maxHeight: above } : { top: pane.height - below, maxHeight: below }) }
}

export interface DesktopPopoverOptions<M, R = never> extends PopoverOptions<M, R> {
	readonly label: string
	readonly anchor: Native.Rect
	readonly pane: { readonly width: number; readonly height: number }
	readonly side?: "top" | "bottom" | undefined
	readonly align?: "left" | "right" | undefined
	readonly width?: number | undefined
}

export const DesktopPopover = <M, R = never>(h: Native.H<M>, options: DesktopPopoverOptions<M, R>) => {
	if (!options.open) return null
	const width = options.width ?? 320
	return overlay(h, { id: options.id, title: options.label, children: options.children, width, close: t(h, "sheet.close"), onClose: options.onOpenChange(false),
		placement: popoverPlacement(options.anchor, options.pane, width, themeOf(h).space.xs, options.side ?? "bottom", options.align ?? "left") })
}
