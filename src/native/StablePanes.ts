import type * as Native from "@effect/ui-native/Native"
import { type LayoutValue, MEDIUM } from "../layout/key.ts"

/** Keeps both keyed pane parents alive. The covered pane retains its scroll viewport,
 * but cannot intercept taps or be discovered by a screen reader. Do not mount twice. */
export function stablePanes<M>(h: Native.H<M>, layout: LayoutValue, selected: boolean) {
	// A fold only divides the panes if both sides can hold a compact screen.
	const { width, hinge: fold } = layout
	const minimum = MEDIUM / 2
	const hinge = fold !== null && fold.width > 0 && fold.start >= minimum && width - fold.start - fold.width >= minimum ? fold : null
	const paired = hinge !== null || layout.size !== "compact"
	const list = paired || !selected
	const detail = paired || selected
	const pane = (id: string, visible: boolean) =>
		h.view
			.key(id)
			.prop("testID", id)
			.prop("pointerEvents", visible ? "auto" : "none")
			.prop("accessibilityElementsHidden", !visible)
			.prop("importantForAccessibility", visible ? "auto" : "no-hide-descendants")
	const hidden = { position: "absolute", inset: 0, opacity: 0 } as const
	const fill = { flex: 1, minWidth: 0, minHeight: 0 } as const
	return {
		list, detail, hinge,
		listWidth: Math.min(316, Math.floor(width * 0.42)),
		queueView: pane("queue", list),
		detailView: pane("detail", detail),
		queueFrame: list ? fill : hidden,
		detailFrame: detail ? fill : hidden,
	}
}
