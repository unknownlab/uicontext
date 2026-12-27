import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { VirtualList } from "@effect/ui-native/kit/VirtualList"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { MultiSelectOption } from "../../MultiSelect.core.ts"
import { a11yState } from "../AccessibilityState.ts"
import { GlyphView } from "../Glyph.ts"
import { pressFeedback, themeOf, themeSource } from "../Theme.ts"
import { desktop } from "../tokens.ts"
import { DesktopField } from "./TextField.ts"
import { editor, focusEditor, list, reveal } from "./Reveal.ts"

const Props = Schema.Struct({
	id: Schema.String, label: Schema.String, text: Schema.String, placeholder: Schema.optional(Schema.String), empty: Schema.String,
	open: Schema.Boolean, items: Schema.Array(MultiSelectOption), selected: Schema.Array(Schema.String),
	typed: Schema.optional(Schema.NullOr(Schema.String)),
	disabled: Schema.optional(Schema.Boolean), readOnly: Schema.optional(Schema.Boolean), autoFocus: Schema.optional(Schema.Boolean),
})
const Msg = UiSchema.TaggedEnum({
	Typed: { text: Schema.String }, Focused: {}, Blurred: {}, Closed: {}, Reset: {},
	Moved: { by: Schema.Int }, Pointed: { value: Schema.NullOr(Schema.String) }, Picked: { value: Schema.String },
})
const Events = UiSchema.TaggedEnum({ Open: {}, Close: {}, Change: { text: Schema.String }, Choose: { value: Schema.String } })
const steps = new Map([["ArrowDown", 1], ["ArrowUp", -1], ["PageDown", 6], ["PageUp", -6]])

/** The editor keeps focus. An option's value, not its index, survives a new set of results.
 * The owning core supplies filtered rows and decides whether a pick is accepted. */
export const Choices = Native.component({
	name: "DesktopChoices", props: Props, message: Msg, events: Events, reads: { theme: themeSource },
	model: Schema.Struct({ active: Schema.NullOr(Schema.String), over: Schema.Boolean }),
}).make({
	init: ($) => {
		const start = $.set({ active: null, over: false })
		return $.props.autoFocus && !$.props.disabled ? start.run(focusEditor.make({})) : start
	},
	onPropsChange: (p, previous) => !p.open || p.text !== previous.text ? Msg.Reset() : undefined,
	update: {
		Reset: ($) => $.set({ active: null, over: false }),
		Focused: ($) => $.props.disabled || $.props.open ? $.model : $.emit(Events.Open()),
		Blurred: ($) => $.model.over ? $.model : $.emit(Events.Close()),
		Closed: ($) => $.set({ active: null, over: false }).emit(Events.Close()),
		Typed: ($, { text }) => {
			if ($.props.disabled) return $.model
			const next = $.set({ active: null, over: false }).run(reveal.make({ y: 0 }))
			return ($.props.open ? next : next.emit(Events.Open())).emit(Events.Change({ text }))
		},
		Pointed: ($, { value }) => $.evolve({ active: value, over: value !== null }),
		Moved: ($, { by }) => {
			if ($.props.disabled) return $.model
			if (!$.props.open) return $.emit(Events.Open())
			const items = $.props.items.filter((item) => !item.disabled)
			const at = items.findIndex((item) => item.value === $.model.active)
			const index = at < 0 ? (by > 0 ? 0 : items.length - 1) : Math.max(0, Math.min(items.length - 1, at + by))
			const item = items[index]
			if (item === undefined) return $.model
			const y = ($.props.items.indexOf(item) - 2) * desktop.row
			const next = $.set({ active: item.value, over: false })
			return $.props.items.length > 100 ? next : next.run(reveal.make({ y }))
		},
		Picked: ($, { value }) => !$.props.open || $.props.disabled || $.props.readOnly || !$.props.items.some((i) => i.value === value && !i.disabled)
			? $.model : $.evolve({ over: false }).emit(Events.Choose({ value })),
	},
	view: (h, model) => {
		const p = h.props
		const t = themeOf(h)
		const open = p.open && !p.disabled
		const active = p.items.find((i) => i.value === model.active && !i.disabled)
		const row = (item: typeof p.items[number]) => {
			const selected = p.selected.includes(item.value)
			const locked = !!p.readOnly || !!item.disabled
			return (locked ? h.view : Pressable(h, {
				element: h.view.forward((node) => node.prop("focusable", false)),
				onPress: Msg.Picked({ value: item.value }), onHoverIn: Msg.Pointed({ value: item.value }),
				onHoverOut: Msg.Pointed({ value: null }), props: pressFeedback({ backgroundColor: t.color.pressed }),
			}))
				.key(item.value).prop("role", "button").prop("focusable", false).prop("accessibilityLabel", item.label)
				.prop("accessibilityHint", item.description).prop("accessibilityState", a11yState({ selected, disabled: locked }))
				.style({ flexDirection: "row", alignItems: "center", height: desktop.row, gap: t.space.sm, paddingHorizontal: t.space.md,
					cursor: locked ? "auto" : "pointer", opacity: item.disabled ? t.state.disabled : 1,
					backgroundColor: active === item ? t.color.hover : selected ? t.color.selected : t.color.panel })
				.children(item.glyph && GlyphView(h, item.glyph),
					h.text.prop("numberOfLines", 1).style({ ...t.type.control, color: t.color.fg, flexShrink: 1 }).children(item.label),
					item.description !== undefined && h.text.prop("numberOfLines", 1).style({ ...t.type.meta, color: t.color.muted, flexShrink: 1 }).children(item.description),
					selected && h.text.style({ color: t.color.accent }).children("✓"))
		}
		const target = active?.value ?? p.typed
		const scroll = h.scroll.keyboardShouldPersistTaps("handled").prop("role", "list").prop("accessibilityLabel", p.label)
			.style({ maxHeight: desktop.row * 6, backgroundColor: t.color.panel, borderRadius: t.corner.control })
		return h.view.style({ gap: t.space.xxs }).children(
			DesktopField(h, { id: p.id, label: p.label, value: p.text, placeholder: p.placeholder, disabled: p.disabled,
				autoFocus: p.autoFocus, hint: active?.label, onFocus: (focused) => focused ? Msg.Focused() : Msg.Blurred(),
				onChange: (text) => Msg.Typed({ text }), onSubmit: open && target != null ? Msg.Picked({ value: target }) : p.typed === null ? undefined : Msg.Closed(),
				onKey: (key) => {
					const by = steps.get(key)
					return by !== undefined ? Msg.Moved({ by }) : key === "Escape" ? Msg.Closed() : undefined
				},
			}).ref(editor).prop("accessibilityState", a11yState({ expanded: open, disabled: !!p.disabled })),
			open && (p.items.length === 0 ? h.text.prop("role", "status").style({ ...t.type.meta, color: t.color.muted }).children(p.empty)
				: p.items.length <= 100 ? scroll.ref(list).children(p.items.map(row)) : VirtualList(h, {
					props: { keys: p.items.map((item) => item.value), itemSize: desktop.row, measure: false,
						...(!active || model.over ? {} : { scrollTo: { target: { _tag: "Index", index: p.items.indexOf(active) }, align: "center" } }) },
					view: (window) => window.list(scroll.style({ height: desktop.row * 6 })).children(window.items.map((index) => {
						const item = p.items[index]
						return item && window.item({ element: row(item), index })
					})),
				})),
		)
	},
})
