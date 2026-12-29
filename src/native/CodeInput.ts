import * as Native from "@effect/ui-native/Native"
import { Effect, Option, Schema } from "effect"
import { Command, Component, Renderer, UiSchema } from "effect/ui"
import { changeIndent, codeFrame, type CodeOptions } from "../CodeInput.core.ts"
import { codeInputLabels } from "../locale/en/codeInput.ts"
import { editorLabels } from "../locale/en/editor.ts"
import { labels } from "../locale/labels.ts"
import { localeSource } from "../locale/key.ts"
import { Button } from "./Button.ts"
import { themeOf, themeSource } from "./Theme.ts"

const { t } = labels({ ...codeInputLabels, ...editorLabels })
const field = Native.ref("CodeInput.editor")
const range = { start: Schema.Int, end: Schema.Int }
const select = Command.make("CodeInput.Select", { args: range }, ({ start, end }) => Effect.gen(function* () {
	const node = yield* Renderer.Refs.use((refs) => refs.lookup(field))
	const host = yield* Effect.serviceOption(Native.Host)
	if (Option.isSome(node) && Option.isSome(host)) {
		host.value.focus(node.value)
		Native.setSelection(host.value, node.value, start, end)
	}
	return Component.noop
}))
const Msg = UiSchema.TaggedEnum({ Selected: range, Typed: { value: Schema.String }, Indented: { remove: Schema.Boolean } })
const Events = UiSchema.TaggedEnum({ Changed: { value: Schema.String } })
const editor = (button: typeof Button, lineHeight: number) => Native.component({
	name: "CodeInput", message: Msg, events: Events, reads: { theme: themeSource, locale: localeSource },
	props: Schema.Struct({ value: Schema.String, label: Schema.String, rows: Schema.Int, locked: Schema.Boolean, invalid: Schema.Boolean,
		unit: Schema.String, placeholder: Schema.optional(Schema.String), wrap: Schema.Boolean }), model: Schema.Struct(range),
}).make({
	init: () => ({ start: 0, end: 0 }),
	update: {
		Selected: ($, { start, end }) => $.set({ start, end }),
		Typed: ($, { value }) => $.props.locked ? $.model : $.emit(Events.Changed({ value })),
		Indented: ($, { remove }) => {
			if ($.props.locked) return $.model
			const edit = changeIndent($.props.value, $.model.start, $.model.end, $.props.unit, remove)
			if (!edit) return $.model
			const { value, start, end } = edit
			return $.set({ start, end }).emit(Events.Changed({ value })).run(select.make({ start, end }))
		},
	},
	view: (h) => {
		const theme = themeOf(h)
		const p = h.props
		const input = h.input.ref(field).value(p.value).prop("multiline", true).prop("editable", !p.locked)
			.prop("autoCorrect", false).prop("autoCapitalize", "none").prop("accessibilityLabel", p.label).prop("placeholder", p.placeholder)
			.style({ ...theme.type.body, fontFamily: theme.monospace, lineHeight, color: theme.color.fg, backgroundColor: theme.color.panel,
				minWidth: "100%", height: p.rows * lineHeight + 2 * theme.space.sm, textAlignVertical: "top", padding: theme.space.sm,
				borderWidth: 1, borderColor: p.invalid ? theme.color.danger : theme.color.lineStrong, borderRadius: theme.corner.control })
			.on("input", ({ value }) => Msg.Typed({ value })).on("selectionChange", ({ selection }) => Msg.Selected(selection))
		return h.view.style({ gap: theme.space.xs }).children(
			p.wrap ? input : h.scroll.horizontal(true).keyboardShouldPersistTaps("handled").contentContainerStyle({ flexGrow: 1 }).children(input),
			!p.locked && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				button(h, { label: t(h, "editor.indent"), emphasis: "ghost", size: "sm", onPress: Msg.Indented({ remove: false }) }),
				button(h, { label: t(h, "editor.outdent"), emphasis: "ghost", size: "sm", onPress: Msg.Indented({ remove: true }) })))
	},
})

export const codeEditor = (button: typeof Button, lineHeight: number) => {
	const Editor = editor(button, lineHeight)
	return <M>(h: Native.H<M>, options: CodeOptions<M>) => {
		const theme = themeOf(h)
		const { value, label, rows, locked, invalid, problems } = codeFrame(options)
		return h.view.style({ gap: theme.space.xs, opacity: options.disabled ? theme.state.disabled : 1 }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
			Editor(h, { key: options.key, props: { value, label, rows, locked, invalid, unit: options.indent ?? "  ", wrap: !!options.wrap, placeholder: options.placeholder },
				onEmit: { Changed: ({ value }) => options.onInput(value) } }),
			problems.map(({ line, tone, message }, i) => h.text.key(`${line}:${i}`).prop("role", tone === "error" ? "alert" : "status")
				.style({ ...theme.type.meta, color: tone === "error" ? theme.color.danger : theme.color.muted })
				.children(t(h, tone === "error" ? "codeInput.error" : "codeInput.warning", { line, message }))))
	}
}
export const CodeInput = codeEditor(Button, 22)
