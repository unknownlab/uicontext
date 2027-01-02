import { Pan } from "@effect/ui-native/kit/Pan"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { directionSource } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { WithLayout } from "../Layout.ts"
import { splitSurface, splitWidth, type SplitViewOptions } from "../SplitView.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

const Msg = UiSchema.TaggedEnum({ Start: {}, Drag: { dx: Schema.Finite }, End: {}, Cancel: {}, Step: { by: Schema.Int }, Hover: { over: Schema.Boolean } })
const Events = UiSchema.TaggedEnum({ Moved: { width: Schema.Int }, Committed: { width: Schema.Int } })
const actions = [{ name: "increment" }, { name: "decrement" }]
// A pan reports cumulative displacement. Remember the initial width, not the value from the
// latest controlled redraw. A cancelled gesture restores it and never commits a preference.
export const SplitHandle = Native.component({
	name: "SplitHandle", props: Schema.Struct({ width: Schema.Int, total: Schema.Finite, label: Schema.String }),
	message: Msg, events: Events, reads: { theme: themeSource, locale: localeSource, direction: directionSource },
	model: Schema.Struct({ start: Schema.NullOr(Schema.Int), last: Schema.Int, over: Schema.Boolean }),
}).make({
	init: ({ props }) => ({ start: null, last: props.width, over: false }),
	update: {
		Start: ($) => $.evolve({ start: $.props.width, last: $.props.width }),
		Hover: ($, { over }) => $.evolve({ over }),
		Drag: ($, { dx }) => {
			if ($.model.start === null) return $.model
			const rtl = ($.reads.direction ?? $.reads.locale?.direction) === "rtl"
			const width = splitWidth($.props.total, $.model.start + (rtl ? -dx : dx))
			return width === $.model.last ? $.model : $.evolve({ last: width }).emit(Events.Moved({ width }))
		},
		End: ($) => $.model.start === null || $.model.last === $.model.start ? $.evolve({ start: null })
			: $.evolve({ start: null }).emit(Events.Committed({ width: splitWidth($.props.total, $.model.last) })),
		Cancel: ($) => $.model.start === null ? $.model : $.evolve({ start: null }).emit(Events.Moved({ width: $.model.start })),
		Step: ($, { by }) => {
			const width = splitWidth($.props.total, $.props.width + by)
			return $.model.start !== null || width === $.props.width ? $.model : $.emit(Events.Moved({ width })).emit(Events.Committed({ width }))
		},
	},
	view: (h, model) => {
		const t = themeOf(h)
		const active = model.over || model.start !== null
		const p = h.props
		return Pan(h, { props: { threshold: 0 }, onStart: Msg.Start(), onMove: ({ dx }) => Msg.Drag({ dx }), onEnd: Msg.End(), onCancel: Msg.Cancel() })
			.prop("testID", "split-resize").prop("role", "slider").prop("accessibilityLabel", p.label)
			.prop("accessibilityValue", { min: splitWidth(p.total, 0), max: splitWidth(p.total, p.total), now: p.width })
			.prop("accessibilityActions", actions).on("accessibilityAction", ({ actionName }) => actionName === "increment" ? Msg.Step({ by: 16 }) : actionName === "decrement" ? Msg.Step({ by: -16 }) : undefined)
			.on("pointerEnter", Msg.Hover({ over: true })).on("pointerLeave", Msg.Hover({ over: false }))
			.style({ width: t.space.md, cursor: "pointer", alignItems: "center", justifyContent: "center" })
			.children(h.view.style({ width: active ? 2 : 1, height: "100%", backgroundColor: active ? t.color.accent : t.color.line }))
	},
})

export interface DesktopSplitOptions<M, R = never> extends SplitViewOptions<M, R> {
	/** Keep the full workspace available until a record is opened. */
	readonly collapseClosed?: boolean | undefined
	readonly listWidth: number
	readonly onResize: (width: number) => M
	/** Save this event, not each pointer movement. */
	readonly onCommit?: ((width: number) => M) | undefined
}
export const DesktopSplitView = <M, R = never>(h: Native.H<M>, options: DesktopSplitOptions<M, R>) => WithLayout<M, R>(h, {
	key: options.key, view: (layout) => options.collapseClosed && !options.open ? h.view.style({ flex: 1 }).children(options.list) : splitSurface(h, options, layout,
		(label) => DesktopButton(h, { label, emphasis: "ghost", onPress: options.onBack }).style({ alignSelf: "flex-start" }),
		(width) => SplitHandle(h, { props: { width, total: layout.width, label: options.listLabel }, onEmit: {
			Moved: ({ width }) => options.onResize(width), Committed: ({ width }) => options.onCommit?.(width),
		} })),
})
