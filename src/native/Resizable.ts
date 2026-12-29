import type * as Native from "@effect/ui-native/Native"
import { type ResizablePanel, resizeSteps } from "../Resizable.core.ts"
import { labels } from "../locale/labels.ts"
import { resizableLabels } from "../locale/en/resizable.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(resizableLabels)
/** Controls sit outside the sized surface so they remain reachable when a pane is folded. */
export const ResizablePanels = <M, R = never>(h: Native.H<M>, options: {
	readonly label: string
	readonly panels: readonly (ResizablePanel & { readonly content: Native.NoTextInput<M, R> })[]
	readonly sizes: readonly number[]
	readonly last: readonly number[]
	readonly direction?: "horizontal" | "vertical"
	readonly onResize: (sizes: readonly number[]) => M
}) => {
	const theme = themeOf(h)
	const { panels, sizes } = options
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label).style({ flex: 1, gap: theme.space.sm }).children(
		h.view.style({ flex: 1, flexDirection: options.direction === "horizontal" ? "row" : "column" }).children(
			panels.map((panel, i) => h.view.key(panel.id).prop("accessibilityLabel", panel.label).prop("role", "group")
				.prop("importantForAccessibility", sizes[i] === 0 ? "no-hide-descendants" : "auto")
				.style({ flexGrow: sizes[i] ?? panel.defaultSize, flexBasis: 0, minWidth: 0, minHeight: 0, overflow: "hidden", display: sizes[i] === 0 ? "none" : "flex" }).children(panel.content))),
		resizeSteps(panels, sizes, options.last).map(({ panel, handle, decrease, increase, folded }) => {
			const label = t(h, "resizable.resizeValue", { value: panel.label })
			const adjust = (sign: string, next: readonly number[] | undefined) => Button(h, { label: sign, accessibilityLabel: `${label} ${sign}`,
				emphasis: "soft", disabled: !next, onPress: next && options.onResize(next) })
			return h.view.key(`resize:${panel.id}`).style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm }).children(
				h.text.style({ ...theme.type.control, color: theme.color.fg, flexShrink: 1 }).children(`${panel.label} · ${sizes[handle]}%`),
				adjust("−", decrease), adjust("+", increase), folded && adjust(`${folded[handle]}%`, folded))
		}),
	)
}
