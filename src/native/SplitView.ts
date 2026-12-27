import type * as Native from "@effect/ui-native/Native"
import { labels, localeRead } from "../locale/labels.ts"
import { splitViewLabels } from "../locale/en/splitView.ts"
import { type LayoutValue, WithLayout } from "./Layout.ts"
import { Button } from "./Button.ts"
import { stablePanes } from "./StablePanes.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(splitViewLabels)
export interface SplitViewOptions<M, R = never> {
	readonly key?: string | undefined
	readonly list: Native.NoTextInput<M, R>
	readonly detail: Native.NoTextInput<M, R>
	readonly open: boolean
	readonly onBack: M
	readonly backLabel: string
	readonly listLabel: string
	readonly detailLabel: string
	/** Preferred list width in points. A physical hinge takes precedence. */
	readonly listWidth?: number | undefined
}

/** Leave enough room to read either pane. Clamping is for presentation, never a write to storage. */
export const splitWidth = (total: number, preferred: number) => {
	const available = Math.max(0, total)
	const min = Math.min(192, available / 2)
	const max = Math.max(min, available - 280)
	return Math.round(Math.max(min, Math.min(max, Number.isFinite(preferred) ? preferred : 316)))
}

/** List and detail are siblings at every width. In particular, never put the editor inside a
 * different navigation container on a resize. The owner chooses when to unmount a closed detail. */
export const splitSurface = <M, R>(h: Native.H<M>, options: SplitViewOptions<M, R>, layout: LayoutValue,
	back: (label: string) => Native.NoTextInput<M>, handle?: (width: number) => Native.NoTextInput<M>) => {
	const panes = stablePanes(h, layout, options.open)
	const paired = panes.list && panes.detail
	const rtl = localeRead(h)?.direction === "rtl"
	const hinge = panes.hinge
	const width = hinge ? (rtl ? layout.width - hinge.start - hinge.width : hinge.start) : splitWidth(layout.width, options.listWidth ?? panes.listWidth)
	const line = themeOf(h).color.line
	return h.view.style({ flex: 1, minHeight: 0, minWidth: 0, flexDirection: "row" }).children(
		panes.queueView.prop("accessibilityLabel", options.listLabel).style(paired ? { width, minHeight: 0 } : panes.queueFrame).children(options.list),
		paired && (hinge ? h.view.key("gap").prop("testID", "split-hinge").style({ width: hinge.width }) : handle ? handle(width)
			: h.view.key("divider").style({ width: themeOf(h).stroke.hairline, backgroundColor: line })),
		panes.detailView.prop("accessibilityLabel", options.detailLabel).style(panes.detailFrame).children(
			!paired && options.open && back(t(h, "splitView.backToBacklabel", { backLabel: options.backLabel })),
			h.view.key("content").style({ flex: 1, minHeight: 0 }).children(options.detail),
		),
	)
}

export const SplitView = <M, R = never>(h: Native.H<M>, options: SplitViewOptions<M, R>) => WithLayout<M, R>(h, {
	key: options.key, view: (layout) => splitSurface(h, options, layout, (label) => Button(h, { label, emphasis: "ghost", onPress: options.onBack }).style({ alignSelf: "flex-start" })),
})
