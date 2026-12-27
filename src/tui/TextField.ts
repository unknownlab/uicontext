import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, hot, point } from "./Actions.ts"
import { tone } from "./tone.ts"

export interface TextFieldOptions<M> extends Action<M> {
	readonly control: true
	readonly value: string
	readonly onChange: (value: string) => M
	readonly placeholder?: string | undefined
	readonly error?: string | undefined
}

/** The editor stays at a stable key across value updates and resizes. A real OpenTUI focus event
 * (including mouse autofocus) must enter control mode before a controlled redraw. */
export const TextField = <M>(h: OpenTui.H<M>, at: Cursor<M>, field: TextFieldOptions<M>) => {
	const selected = !field.disabled && hot(at, field.id)
	const editing = selected && at.focus.level === "control"
	const enter = at.move(point(at.focus, at.block, field.id, true))
	return h.box.key(field.id).style({ flexDirection: "column", flexShrink: 0, minWidth: 0 }).children(
		h.box.style({ height: 3, border: true, borderStyle: "rounded", flexShrink: 0,
			borderColor: selected ? tone.accent : field.error ? tone.danger : tone.line })
			.title((editing ? "» " : selected ? "› " : "") + field.label)
			.children(field.disabled ? h.text.style({ fg: tone.muted, truncate: true, wrapMode: "none" }).children(field.value || field.placeholder || "")
				: h.input.key(field.id).style({ width: "100%", textColor: tone.fg, focusedTextColor: tone.fg, placeholderColor: tone.muted })
					.value(field.value).placeholder(field.placeholder ?? "").focused(editing)
					.on("mousedown", ({ button }) => button === 0 ? enter : undefined).on("focus", enter)
					.on("input", ({ value }) => field.onChange(value))),
		field.error !== undefined && h.text.style({ fg: tone.danger }).children(field.error),
	)
}
