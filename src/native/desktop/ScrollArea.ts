import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { desktop } from "../tokens.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor, list, reveal } from "./Reveal.ts"

const Msg = UiSchema.TaggedEnum({ Size: { size: Schema.Finite }, Content: { size: Schema.Finite }, Scroll: { offset: Schema.Finite },
	Focus: { inside: Schema.Boolean }, Activate: {}, Go: { offset: Schema.Finite } })
const initial = { size: 0, content: 0, offset: 0, focused: false }

/** Wheel and trackpad scrolling stay native. Keyboard pages overlap by one row. Nest one
 * horizontal area inside a vertical one for a table with two independent scroll axes. */
export const DesktopScrollArea = Native.component({
	name: "DesktopScrollArea", slots: ["content"], reads: { theme: themeSource }, message: Msg,
	props: Schema.Struct({ label: Schema.String, horizontal: Schema.optional(Schema.Boolean), testID: Schema.optional(Schema.String), autoFocus: Schema.optional(Schema.Boolean) }),
	model: Schema.Struct({ size: Schema.Finite, content: Schema.Finite, offset: Schema.Finite, focused: Schema.Boolean }),
}).make({
	init: ($) => $.props.autoFocus ? $.set(initial).run(focusEditor.make({})) : initial,
	update: {
		Size: ($, { size }) => $.evolve({ size }), Content: ($, { size }) => $.evolve({ content: size }),
		Scroll: ($, { offset }) => $.evolve({ offset }), Focus: ($, { inside }) => $.evolve({ focused: inside }),
		Activate: ($) => $.set($.model).run(focusEditor.make({})),
		Go: ($, { offset }) => {
			const next = Math.max(0, Math.min(offset, $.model.content - $.model.size))
			return $.evolve({ offset: next }).run(reveal.make($.props.horizontal ? { x: next, y: 0 } : { y: next }))
		},
	},
	view: (h, model) => {
		const horizontal = !!h.props.horizontal
		const id = h.props.testID ?? "scroll-area"
		const page = Math.max(desktop.row, model.size - desktop.row)
		const axis = (rect: { width: number; height: number }) => horizontal ? rect.width : rect.height
		return h.view.style({ flex: 1, minHeight: 0, minWidth: 0, borderWidth: 1, borderColor: model.focused ? themeOf(h).color.accent : "transparent" }).children(
			keyReceiver(h, `${id}-keys`, (key) => {
				if (key === "Home" || key === "End") return Msg.Go({ offset: key === "Home" ? 0 : model.content })
				// physical arrows: a horizontal scroll offset counts from the left in both directions.
				const by = key === "PageDown" ? page : key === "PageUp" ? -page : key === (horizontal ? "ArrowRight" : "ArrowDown") ? desktop.row
					: key === (horizontal ? "ArrowLeft" : "ArrowUp") ? -desktop.row : 0
				return by ? Msg.Go({ offset: model.offset + by }) : undefined
			}, (inside) => Msg.Focus({ inside })),
			h.scroll.ref(list).horizontal(horizontal).style({ flex: 1 }).prop("testID", id).prop("role", "region").prop("accessibilityLabel", h.props.label)
				.keyboardShouldPersistTaps("handled").on("press", Msg.Activate())
				.on("layout", ({ layout }) => Msg.Size({ size: axis(layout) })).on("contentSizeChange", (size) => Msg.Content({ size: axis(size) }))
				.on("scroll", ({ x, y }) => Msg.Scroll({ offset: horizontal ? x : y })).children(h.slots.content),
		)
	},
})
