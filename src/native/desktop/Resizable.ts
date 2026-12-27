import { Pan } from "@effect/ui-native/kit/Pan"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { labels } from "../../locale/labels.ts"
import { resizableLabels } from "../../locale/en/resizable.ts"
import { moveHandle, ResizablePanel, toggle } from "../../Resizable.core.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor } from "./Reveal.ts"

const { t } = labels(resizableLabels)
const sizes = Schema.Array(Schema.Finite)
const Msg = UiSchema.TaggedEnum({ Start: {}, Drag: { delta: Schema.Finite }, End: {}, Cancel: {}, Focus: { inside: Schema.Boolean },
	Move: { at: Schema.Finite }, Fold: {} })
const Events = UiSchema.TaggedEnum({ Moved: { sizes }, Committed: { sizes } })
const boundary = (values: ReadonlyArray<number>, index: number) => values.slice(0, index + 1).reduce((a, b) => a + b, 0)
const Handle = Native.component({
	name: "DesktopResizeHandle", message: Msg, events: Events, reads: { theme: themeSource, locale: localeSource, direction: directionSource },
	props: Schema.Struct({ panels: Schema.Array(ResizablePanel), sizes, index: Schema.Int, length: Schema.Finite, vertical: Schema.Boolean }),
	model: Schema.Struct({ from: Schema.NullOr(sizes), to: sizes, last: sizes, focused: Schema.Boolean }),
}).make({
	init: ($) => ({ from: null, to: $.props.sizes, last: $.props.panels.map((p) => p.defaultSize), focused: false }),
	update: {
		Start: ($) => $.evolve({ from: $.props.sizes, to: $.props.sizes }).run(focusEditor.make({})),
		Focus: ($, { inside }) => $.evolve({ focused: inside }),
		Drag: ($, { delta }) => {
			const { from } = $.model
			const p = $.props
			if (!from || p.length <= 0) return $.model
			const by = !p.vertical && readingDirection($.reads) === "rtl" ? -delta : delta
			const to = moveHandle(p.panels, from, p.index, boundary(from, p.index) + 100 * by / p.length)
			return $.evolve({ to }).emit(Events.Moved({ sizes: to }))
		},
		Cancel: ($) => !$.model.from ? $.model : $.evolve({ from: null }).emit(Events.Moved({ sizes: $.model.from })),
		End: ($) => {
			const { from, to } = $.model
			if (!from || from.every((v, i) => v === to[i])) return $.evolve({ from: null })
			return $.evolve({ from: null, last: from.map((v, i) => v || $.model.last[i] || 0) }).emit(Events.Committed({ sizes: to }))
		},
		Move: ($, { at }) => {
			const p = $.props
			const next = moveHandle(p.panels, p.sizes, p.index, at, false)
			return $.model.from ? $.model : $.emit(Events.Moved({ sizes: next })).emit(Events.Committed({ sizes: next }))
		},
		Fold: ($) => {
			const p = $.props
			const next = toggle(p.panels, p.sizes, $.model.last, p.index)
			return !next || $.model.from ? $.model : $.evolve({ last: p.sizes.map((v, i) => v || $.model.last[i] || 0) })
				.emit(Events.Moved({ sizes: next })).emit(Events.Committed({ sizes: next }))
		},
	},
	view: (h, model) => {
		const p = h.props
		const theme = themeOf(h)
		const at = boundary(p.sizes, p.index)
		const id = `resize-${p.index}`
		const vertical = p.vertical
		const line = model.focused || model.from ? theme.color.accent : theme.color.lineStrong
		return Pan(h, { props: { threshold: 0 }, onStart: Msg.Start(), onMove: ({ dx, dy }) => Msg.Drag({ delta: vertical ? dy : dx }), onEnd: Msg.End(), onCancel: Msg.Cancel() })
			.prop("testID", id).prop("role", "slider").prop("accessibilityValue", { now: at, min: 0, max: 100 })
			.prop("accessibilityLabel", t(h, "resizable.resizeValue", { value: p.panels[p.index]?.label ?? "" }))
			.prop("accessibilityActions", [{ name: "increment" }, { name: "decrement" }]).on("accessibilityAction", ({ actionName }) =>
				actionName === "increment" ? Msg.Move({ at: at + 2 }) : actionName === "decrement" ? Msg.Move({ at: at - 2 }) : undefined)
			.style({ justifyContent: "center", alignItems: "center", cursor: "pointer", ...(vertical ? { height: theme.space.md } : { width: theme.space.md }) }).children(
				keyReceiver(h, `${id}-keys`, (physical) => {
					const key = inlineKey(physical, readingDirection(h.reads))
					if (key === "Enter") return Msg.Fold()
					if (key === "Escape") return Msg.Cancel()
					if (key === "Home" || key === "End") return Msg.Move({ at: key === "Home" ? 0 : 100 })
					if (key === (vertical ? "ArrowDown" : "ArrowRight")) return Msg.Move({ at: at + 2 })
					if (key === (vertical ? "ArrowUp" : "ArrowLeft")) return Msg.Move({ at: at - 2 })
				}, (inside) => Msg.Focus({ inside })),
				h.view.style({ backgroundColor: line, ...(vertical ? { width: "100%", height: 2 } : { height: "100%", width: 2 }) }),
			)
	},
})

/** The caller keeps percentages and saves only commits. `length` is the laid-out group's
 * width (height when stacked); the handles don't count toward the panels' shares. */
export function DesktopResizable<M, R = never>(h: Native.H<M>, options: {
	readonly label: string
	readonly panels: ReadonlyArray<ResizablePanel & { readonly content: Native.NoTextInput<M, R> }>
	readonly sizes: ReadonlyArray<number>
	readonly length: number
	readonly direction?: "horizontal" | "vertical" | undefined
	readonly onResize: (sizes: ReadonlyArray<number>) => M
	readonly onCommit?: ((sizes: ReadonlyArray<number>) => M) | undefined
}) {
	const vertical = options.direction === "vertical"
	const panels = options.panels.map(({ id, label, defaultSize, min, max, collapsible }) => ({ id, label, defaultSize, min, max, collapsible }))
	const length = options.length - (panels.length - 1) * themeOf(h).space.md
	const values = panels.map((p, index) => options.sizes[index] ?? p.defaultSize)
	return h.view.prop("accessibilityLabel", options.label).style({ flex: 1, flexDirection: vertical ? "column" : "row" }).children(
		options.panels.flatMap(({ id, content }, index) => {
			const folded = values[index] === 0
			return [h.view.key(`panel:${id}`).style({ flexBasis: 0, flexGrow: values[index], minWidth: 0, minHeight: 0, overflow: "hidden" })
				.prop("pointerEvents", folded ? "none" : "auto").prop("accessibilityElementsHidden", folded).children(content),
				index < panels.length - 1 && Handle(h, { key: `handle:${id}`, props: { panels, sizes: values, index, length, vertical },
					onEmit: { Moved: ({ sizes }) => options.onResize(sizes), Committed: ({ sizes }) => options.onCommit?.(sizes) } })]
		}),
	)
}
