import type { OpenTui } from "@effect/ui-opentui"
import type { Validated } from "../forms/Form.core.ts"
import { type Cursor, type Focus, point } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

export { make } from "../forms/Form.core.ts"

interface FormOptions<M> {
	readonly fields: readonly {
		readonly path: string
		readonly label: string
		readonly placeholder?: string
		readonly disabled?: boolean
	}[]
	readonly pending?: boolean
	readonly onChange: (path: string, value: string) => M
	readonly onSubmit: M
}

/** A single action block of string editors. Use the same items for actionKeys and Form.
 * Paths (including row IDs) identify editors; changing a translated label doesn't reset one. */
export const formItems = <M, V, D>(validation: Validated<V, D>, options: FormOptions<M>) => {
	const names = new Map(options.fields.map(({ path, label }) => [path, label]))
	const items = options.fields.map(({ path, label, disabled, placeholder }, y): TextFieldOptions<M> => {
		const field = validation.field(path)
		return {
			id: path, x: 0, y, control: true, disabled: !!(options.pending || disabled),
			label: field.required ? `${label} *` : label, value: String(field.value ?? ""), placeholder,
			onChange: (value) => options.onChange(path, value),
			onSubmit: options.pending || disabled || validation.validating ? undefined : options.onSubmit,
		}
	})
	const errors = validation.errors.map(({ path, label, message }) => ({ path, text: `${names.get(path) ?? label}: ${message}` }))
	const editable = new Set(items.filter((item) => !item.disabled).map((item) => item.id))
	const first = errors.find(({ path }) => editable.has(path))
	return {
		items, errors, formError: validation.formError,
		/** Call after submit or rejection, not on every keystroke. */
		focusError: (focus: Focus, block: string) => first ? point(focus, block, first.path, true) : focus,
	}
}

/** Reserve three rows for the current editor. Show its error first when the pane is short.
 * The navigation block still contains every field, including the ones outside this window. */
export const Form = <M>(h: OpenTui.H<M>, at: Cursor<M>, form: ReturnType<typeof formItems<M, unknown, unknown>>, height: number) => {
	const { items, errors, formError } = form
	const current = at.focus.last[at.block]
	const active = Math.max(0, items.findIndex((item) => item.id === current))
	const selected = errors.find(({ path }) => path === current)
	const lines = [
		...(selected ? [selected.text] : []),
		...(formError === undefined ? [] : [formError]),
		...errors.filter((error) => error !== selected).map(({ text }) => text),
	].slice(0, Math.max(0, height - (items.length ? 3 : 0)))
	const count = Math.max(1, Math.floor((height - lines.length) / 3))
	const from = Math.max(0, active - count + 1)
	return h.box.style({ height, flexDirection: "column", overflow: "hidden" }).children(
		...items.slice(from, from + count).map((item) => TextField(h, at, item)),
		...lines.map((text) => h.text.style({ height: 1, fg: tone.danger, truncate: true, wrapMode: "none" }).children(text)),
	)
}
