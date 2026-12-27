import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor } from "./Reveal.ts"

const TriggerMsg = UiSchema.TaggedEnum({ Focus: { inside: Schema.Boolean }, Return: {}, Press: {} })
const TriggerEvents = UiSchema.TaggedEnum({ RequestedOpen: {} })

/** Keep the trigger mounted beside the screen's content. Return focus only on an actual
 * open → closed transition, not on a rejected request or a layout change. */
export const DesktopTrigger = Native.component({
	name: "DesktopTrigger", props: Schema.Struct({ id: Schema.String, label: Schema.String, open: Schema.Boolean,
		disabled: Schema.optional(Schema.Boolean), autoFocus: Schema.optional(Schema.Boolean) }),
	model: Schema.Struct({ focused: Schema.Boolean }), message: TriggerMsg, events: TriggerEvents, reads: { theme: themeSource },
}).make({
	init: ($) => $.props.autoFocus && !$.props.open && !$.props.disabled ? $.set({ focused: false }).run(focusEditor.make({})) : { focused: false },
	onPropsChange: (p, before) => before.open && !p.open && !p.disabled ? TriggerMsg.Return() : undefined,
	update: {
		Focus: ($, { inside }) => $.evolve({ focused: inside }),
		Return: ($) => $.set($.model).run(focusEditor.make({})),
		Press: ($) => $.props.open || $.props.disabled ? $.model : $.emit(TriggerEvents.RequestedOpen()),
	},
	view: (h, model) => {
		const p = h.props
		return h.view.children(
			!p.disabled && !p.open && keyReceiver(h, `${p.id}-keys`, (key) => key === "Enter" || key === " " || key === "ArrowDown" ? TriggerMsg.Press() : undefined,
				(inside) => TriggerMsg.Focus({ inside })),
			DesktopButton(h, { label: p.label, testID: p.id, disabled: p.disabled, onPress: TriggerMsg.Press() }, { expanded: p.open })
				.style(model.focused && !p.open ? { borderColor: themeOf(h).color.accent, borderWidth: 1 } : {}),
		)
	},
})

const Msg = UiSchema.TaggedEnum({ Layout: {}, Focus: { inside: Schema.Boolean }, Move: { index: Schema.Int }, Press: { index: Schema.Int } })
const Events = UiSchema.TaggedEnum({ Pressed: { index: Schema.Int } })
const Layer = Native.component({
	name: "DesktopLayer", slots: ["body"], props: Schema.Struct({ id: Schema.String, labels: Schema.Array(Schema.String), disabled: Schema.Boolean, danger: Schema.Boolean,
		title: Schema.String, width: Schema.Finite, placement: Schema.optional(Schema.Struct({ left: Schema.Finite, top: Schema.optional(Schema.Finite),
			bottom: Schema.optional(Schema.Finite), width: Schema.Finite, maxHeight: Schema.Finite })) }),
	model: Schema.Struct({ active: Schema.Int, focused: Schema.Boolean }), message: Msg, events: Events,
	reads: { theme: themeSource, direction: directionSource, locale: localeSource },
}).make({
	init: ($) => $.set({ active: 0, focused: false }).run(focusEditor.make({})),
	onPropsChange: (p, before) => p.disabled || p.labels.length !== before.labels.length ? Msg.Move({ index: 0 }) : undefined,
	update: {
		Focus: ($, { inside }) => $.evolve({ focused: inside }),
		// GPUI synchronizes the modal's accessibility scope on a window resize.
		Layout: ($) => $.set($.model).run(focusEditor.make({})),
		Move: ($, { index }) => $.evolve({ active: index }),
		Press: ($, { index }) => index && $.props.disabled ? $.model : $.emit(Events.Pressed({ index })),
	},
	view: (h, model) => {
		const t = themeOf(h)
		const p = h.props
		const last = p.disabled ? 0 : p.labels.length - 1
		const active = Math.min(last, model.active)
		const actions = h.view.style({ flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: t.space.sm }).children(
			keyReceiver(h, `${p.id}-actions`, (physical) => {
				const key = inlineKey(physical, readingDirection(h.reads))
				if (key === "Escape") return Msg.Press({ index: 0 })
				if (key === "Enter" || key === " ") return Msg.Press({ index: active })
				if (key === "Home" || key === "End") return Msg.Move({ index: key === "Home" ? 0 : last })
				if (["Tab", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(key)) return Msg.Move({ index: last - active })
			}, (inside) => Msg.Focus({ inside })),
			p.labels.map((label, index) => DesktopButton(h, { label, disabled: index !== 0 && p.disabled, onPress: Msg.Press({ index }),
				tone: index === 0 ? "neutral" : p.danger ? "danger" : "primary", testID: `${p.id}-${index}` })
				.key(String(index)).style(model.focused && index === active ? { borderWidth: 2, borderColor: t.color.fg } : {})),
		)
		const close = Msg.Press({ index: 0 })
		return h.view.style({ position: "absolute", inset: 0, justifyContent: "center", alignItems: "center", padding: t.space.md })
			.prop("accessibilityViewIsModal", true).on("accessibilityEscape", close).on("layout", Msg.Layout()).children(
				Pressable(h, p.danger ? {} : { onPress: close }).prop("testID", `${p.id}-outside`)
					.prop("focusable", false).prop("importantForAccessibility", "no").style({ position: "absolute", inset: 0, ...(!p.placement && { backgroundColor: t.color.scrim }) }),
				h.view.prop("role", p.danger ? "alert" : undefined).prop("accessibilityLabel", p.title)
					.style({ width: "100%", maxWidth: p.width, maxHeight: "100%", padding: t.space.lg, gap: t.space.md,
						backgroundColor: t.color.overlay, borderWidth: t.stroke.hairline, borderColor: t.color.line, borderRadius: t.corner.modal,
						...t.shadow.modal, ...(p.placement && { position: "absolute", ...p.placement }) }).children(
						h.text.prop("role", "heading").style({ ...t.type.section, color: t.color.fg }).children(p.title),
						h.scroll.style({ flexGrow: 0, flexShrink: 1 }).keyboardShouldPersistTaps("handled").contentContainerStyle({ gap: t.space.md }).children(h.slots.body),
						actions,
					),
			)
	},
})

/** Mount last in a bounded screen or pane. The scrim covers that surface, not the OS window. */
export function overlay<M, R>(h: Native.H<M>, options: {
	readonly id: string
	readonly title: string
	readonly description?: string | undefined
	readonly alert?: boolean | undefined
	readonly width: number
	readonly placement?: { left: number; top?: number; bottom?: number; width: number; maxHeight: number } | undefined
	readonly children?: Native.NoTextInput<M, R> | undefined
	readonly close: string
	readonly onClose: M | undefined
	readonly action?: { readonly label: string; readonly disabled?: boolean | undefined; readonly onPress: M } | undefined
}) {
	const t = themeOf(h)
	const { id, action, onClose } = options
	return Layer(h, { key: id, props: { id, title: options.title, width: options.width, placement: options.placement,
		labels: action ? [options.close, action.label] : [options.close], disabled: !!action?.disabled, danger: !!options.alert },
		slots: { body: h.view.style({ gap: t.space.md }).children(options.description !== undefined && h.text.style({ ...t.type.body, color: t.color.muted }).children(options.description), options.children) },
		onEmit: { Pressed: ({ index }) => index === 0 ? onClose : action?.onPress } })
}
