import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { MenuEntry } from "../../Menu.core.ts"
import { menuLines, type MenuLine } from "../../MenuRows.ts"
import { localeSource } from "../../locale/key.ts"
import { labels } from "../../locale/labels.ts"
import { commandMenuLabels } from "../../locale/en/commandMenu.ts"
import { a11yState } from "../AccessibilityState.ts"
import { GlyphView } from "../Glyph.ts"
import { themeOf, themeSource, pressFeedback } from "../Theme.ts"
import { desktop } from "../tokens.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"
import { editor, focusEditor, list, reveal } from "./Reveal.ts"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"

const { t } = labels(commandMenuLabels)
const Props = Schema.Struct({
	label: Schema.String, entries: Schema.Array(MenuEntry), submenu: Schema.NullOr(Schema.String),
	placeholder: Schema.optional(Schema.String), empty: Schema.optional(Schema.String),
})
const Msg = UiSchema.TaggedEnum({
	Typed: { text: Schema.String }, Moved: { by: Schema.Int }, Pointed: { value: Schema.String },
	Picked: { value: Schema.String }, Next: {}, Previous: {}, Back: {}, Close: {},
})
const Events = UiSchema.TaggedEnum({
	Pick: { value: Schema.String }, Submenu: { value: Schema.NullOr(Schema.String) },
	Change: { query: Schema.String }, Traverse: { by: Schema.Int }, Close: {},
})
const rows = (props: typeof Props.Type, query: string) => menuLines(props.entries, props.submenu, query)
const reset = { query: "", active: null }
const lineHeight = (line: MenuLine) => line.kind === "Separator" ? desktop.row / 2 : line.description === undefined ? desktop.row : desktop.row * 2

/** An in-window menu, not a system menu. The parent owns what is open and receives the
 * original menu values. Only the editor's draft and highlight live here. */
export const MenuPanel = Native.component({
	name: "DesktopMenuPanel", props: Props, model: Schema.Struct({ query: Schema.String, active: Schema.NullOr(Schema.String) }),
	message: Msg, events: Events, reads: { theme: themeSource, locale: localeSource, direction: directionSource },
}).make({
	init: ($) => $.set(reset).run(focusEditor.make({})),
	update: {
		Typed: ($, { text }) => $.set({ query: text, active: null }).run(reveal.make({ y: 0 })).emit(Events.Change({ query: text })),
		Pointed: ($, { value }) => $.evolve({ active: value }),
		Moved: ($, { by }) => {
			const { lines } = rows($.props, $.model.query)
			const items = lines.filter((item) => !item.disabled)
			if (items.length === 0) return $.model
			const index = items.findIndex((item) => item.value === $.model.active)
			const next = index < 0 ? (by > 0 ? 0 : items.length - 1) : (index + by + items.length) % items.length
			const item = items[next]
			if (!item) return $.model
			const y = lines.slice(0, lines.indexOf(item)).reduce((sum, line) => sum + lineHeight(line), 0)
			return $.evolve({ active: item.value }).run(reveal.make({ y: y - 3 * desktop.row }))
		},
		Picked: ($, { value }) => {
			const item = rows($.props, $.model.query).lines.find((i) => !i.disabled && i.value === value)
			if (!item) return $.model
			return item.kind === "Submenu" ? $.set(reset).emit(Events.Submenu({ value })) : $.emit(Events.Pick({ value }))
		},
		Next: ($) => {
			const child = rows($.props, $.model.query).lines.find((item) => item.kind === "Submenu" && item.value === $.model.active && !item.disabled)
			return child ? $.set(reset).emit(Events.Submenu({ value: child.value })) : $.emit(Events.Traverse({ by: 1 }))
		},
		Previous: ($) => $.props.submenu === null ? $.emit(Events.Traverse({ by: -1 })) : $.set(reset).emit(Events.Submenu({ value: null })),
		Back: ($) => $.model.query ? $.set(reset).emit(Events.Change({ query: "" }))
			: $.props.submenu !== null ? $.set(reset).emit(Events.Submenu({ value: null })) : $.emit(Events.Close()),
		Close: ($) => $.emit(Events.Close()),
	},
	view: (h, model) => {
		const theme = themeOf(h)
		const { props } = h
		const direction = readingDirection(h.reads)
		const { page, lines } = rows(props, model.query)
		const active = lines.find((line) => !line.disabled && line.value === model.active)
		const row = (item: MenuLine) => {
			if (item.kind === "Separator") return h.view.key(item.value).style({ height: lineHeight(item), justifyContent: "center" }).children(
				h.view.style({ height: theme.stroke.hairline, backgroundColor: theme.color.line }))
			if (item.kind === "Label") return h.text.key(item.value).prop("role", "heading").prop("numberOfLines", 1).style({ ...theme.type.meta, height: lineHeight(item), color: theme.color.muted }).children(item.label)
			const role = item.kind === "Radio" ? "radio" : item.kind === "Checkbox" ? "checkbox" : "menuitem"
			return (item.disabled ? h.view : Pressable(h, { onPress: Msg.Picked({ value: item.value }), onHoverIn: Msg.Pointed({ value: item.value }), props: pressFeedback({ backgroundColor: theme.color.pressed }) }))
				.key(`row:${item.value}`).prop("role", role).prop("accessibilityLabel", item.label).prop("accessibilityHint", item.description ?? item.shortcut)
				.prop("accessibilityState", a11yState({ checked: item.checked, disabled: !!item.disabled }))
				.style({ flexDirection: "row", alignItems: "center", gap: theme.space.sm, paddingHorizontal: theme.space.sm,
					height: lineHeight(item), cursor: item.disabled ? "auto" : "pointer", opacity: item.disabled ? theme.state.disabled : 1,
					backgroundColor: active === item ? theme.color.hover : theme.color.panel, borderRadius: theme.corner.control })
				.children(item.checked && h.text.style({ color: theme.color.accent }).children("✓"), item.glyph && GlyphView(h, item.glyph),
					h.view.style({ flex: 1 }).children(
						h.text.prop("numberOfLines", 1).style({ ...theme.type.control, color: item.tone === "danger" ? theme.color.danger : theme.color.fg }).children(item.label),
						item.description !== undefined && h.text.prop("numberOfLines", 2).style({ ...theme.type.meta, color: theme.color.muted }).children(item.description)),
					item.shortcut !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(item.shortcut),
					item.kind === "Submenu" && h.text.style({ color: theme.color.muted }).children(direction === "rtl" ? "‹" : "›"))
		}
		const title = page?.label ?? props.label
		return h.view.prop("role", "menu").prop("accessibilityLabel", title).style({ gap: theme.space.xs, padding: theme.space.sm, backgroundColor: theme.color.panel,
			borderColor: theme.color.line, borderWidth: theme.stroke.hairline, borderRadius: theme.corner.control }).children(
			h.view.style({ flexDirection: "row", alignItems: "center", gap: theme.space.xs }).children(
				page && DesktopButton(h, { label: t(h, "commandMenu.back"), emphasis: "ghost", size: "sm", onPress: Msg.Back() }),
				DesktopField(h, { id: "menu-search", label: title, placeholder: props.placeholder ?? title, value: model.query, hint: active?.label, autoFocus: true,
					onChange: (text) => Msg.Typed({ text }), onSubmit: active ? Msg.Picked({ value: active.value }) : undefined,
					onKey: (physical) => {
						const key = inlineKey(physical, direction)
						if (key === "Escape") return Msg.Back()
						if (key === "ArrowDown" || key === "ArrowUp") return Msg.Moved({ by: key === "ArrowDown" ? 1 : -1 })
						if (!model.query && key === "ArrowRight") return Msg.Next()
						if (!model.query && key === "ArrowLeft") return Msg.Previous()
					},
				}).ref(editor).style({ flex: 1, minWidth: 0 }),
				DesktopButton(h, { label: "×", accessibilityLabel: t(h, "commandMenu.escToClose"), emphasis: "ghost", size: "sm", onPress: Msg.Close() }),
			),
			lines.length ? h.scroll.ref(list).key(page?.value ?? "root").keyboardShouldPersistTaps("handled").style({ maxHeight: desktop.row * 9 }).children(lines.map(row))
				: h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.muted }).children(props.empty ?? t(h, "commandMenu.nothingMatchesQueryTry", { query: model.query })),
		)
	},
})
