import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor } from "./Reveal.ts"

const Msg = UiSchema.TaggedEnum({ Hover: { over: Schema.Boolean }, Focus: { inside: Schema.Boolean }, Hide: {}, Show: {}, Press: {} })
const Events = UiSchema.TaggedEnum({ Pressed: {} })
const initial = { hovered: false, focused: false, dismissed: false }

/** A preview belongs to the trigger. Keep it visible when just one of focus and hover leaves,
 * and don't reopen a dismissed hint until a fresh entry. */
export const Preview = Native.component({
	name: "DesktopPreview", slots: ["content"], events: Events, message: Msg, reads: { theme: themeSource },
	props: Schema.Struct({ id: Schema.String, label: Schema.String, text: Schema.optional(Schema.String), above: Schema.Boolean, autoFocus: Schema.Boolean }),
	model: Schema.Struct({ hovered: Schema.Boolean, focused: Schema.Boolean, dismissed: Schema.Boolean }),
}).make({
	init: ($) => $.props.autoFocus ? $.set(initial).run(focusEditor.make({})) : initial,
	update: {
		Hover: ($, { over }) => $.evolve({ hovered: over, dismissed: !over && $.model.dismissed }),
		Focus: ($, { inside }) => $.evolve({ focused: inside, dismissed: !inside && $.model.dismissed }),
		Hide: ($) => $.evolve({ dismissed: true }),
		Show: ($) => $.evolve({ dismissed: false }),
		Press: ($) => $.set($.model).run(focusEditor.make({})).emit(Events.Pressed()),
	},
	view: (h, model) => {
		const p = h.props
		const t = themeOf(h)
		const open = !model.dismissed && (model.hovered || model.focused)
		const hint = p.text !== undefined
		return h.view.style({ alignSelf: "flex-start", zIndex: open ? 1 : 0 })
			.on("pointerEnter", Msg.Hover({ over: true })).on("pointerLeave", Msg.Hover({ over: false })).children(
				keyReceiver(h, `${p.id}-keys`, (key) => {
					if (key === "Escape") return Msg.Hide()
					if (key === "ArrowDown") return Msg.Show()
					if (key === "Enter" || key === " ") return Msg.Press()
				}, (inside) => Msg.Focus({ inside })),
				DesktopButton(h, { label: p.label, testID: p.id, onPress: Msg.Press(), hovered: model.hovered })
					.prop("accessibilityHint", p.text).style(model.focused ? { borderWidth: 1, borderColor: t.color.accent } : {}),
				open && h.view.prop("testID", `${p.id}-preview`).prop("pointerEvents", hint ? "none" : "auto")
					.style({ position: "absolute", start: 0, ...(p.above ? { bottom: "100%" } : { top: "100%" }),
						width: hint ? undefined : 280, maxWidth: 320, padding: hint ? t.space.sm : t.space.md, backgroundColor: hint ? t.color.fg : t.color.overlay,
						borderRadius: t.corner.control, ...t.shadow.raised }).children(
						hint ? h.text.style({ ...t.type.meta, color: t.color.app }).children(p.text) : h.slots.content),
			)
	},
})

export interface PreviewOptions<M> {
	readonly id: string
	readonly label: string
	readonly side?: "top" | "bottom" | undefined
	readonly autoFocus?: boolean | undefined
	readonly onPress: M
}

export const DesktopTip = <M>(h: Native.H<M>, options: PreviewOptions<M> & { readonly text: string }) =>
	Preview(h, { key: options.id, props: { id: options.id, label: options.label, text: options.text, above: options.side !== "bottom", autoFocus: !!options.autoFocus },
		onEmit: { Pressed: () => options.onPress } })
