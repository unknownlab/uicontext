import { type OpenTui, OpenTuiSubscription } from "@effect/ui-opentui"
import { Redacted } from "effect"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { passwordInputLabels } from "../locale/en/passwordInput.ts"
import { type Action, actionRow, type Cursor, hot } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(passwordInputLabels)
export interface SecretEdit {
	readonly value: Redacted.Redacted<string>
	/** Both offsets count Unicode code points, not UTF-16 units. */
	readonly anchor: number
	readonly cursor: number
}
export interface PasswordInputOptions<M> extends SecretEdit {
	readonly label: string
	readonly shown: boolean
	readonly disabled?: boolean
	readonly description?: string
	readonly error?: string
	readonly onInput: (next: SecretEdit) => M
	readonly onSubmit?: M
	readonly onToggleShown: M
}

const bound = (value: number, length: number) => Math.max(0, Math.min(value, length))
export const secretStep = (state: SecretEdit, key: string, text = "", extend = false): SecretEdit => {
	const chars = Array.from(Redacted.value(state.value))
	const cursor = bound(state.cursor, chars.length)
	const anchor = bound(state.anchor, chars.length)
	let start = Math.min(cursor, anchor)
	let end = Math.max(cursor, anchor)
	if (key === "selectAll") return { value: state.value, anchor: 0, cursor: chars.length }
	if (key === "left" || key === "right" || key === "home" || key === "end") {
		const next = key === "home" ? 0 : key === "end" ? chars.length : !extend && start !== end ? key === "left" ? start : end
			: bound(cursor + (key === "left" ? -1 : 1), chars.length)
		return { value: state.value, cursor: next, anchor: extend ? anchor : next }
	}
	if (key === "backspace" || key === "delete") {
		if (start === end && key === "backspace") start = Math.max(0, start - 1)
		else if (start === end) end = Math.min(chars.length, end + 1)
		text = ""
	} else if (key !== "insert" || !text || /\p{Cc}/u.test(text)) return state
	const next = start + Array.from(text).length
	return { value: Redacted.make(chars.slice(0, start).join("") + text + chars.slice(end).join("")), anchor: next, cursor: next }
}

/** Spread these subscriptions beside actionKeys. A hidden value never reaches an input renderable,
 * clipboard or plain-text message. The owner clears reveal state when focus leaves the block. */
export const passwordKeys = <M>(at: Cursor<M>, options: PasswordInputOptions<M>) => {
	if (options.disabled || !hot(at, "secret") || at.focus.level !== "control") return []
	return [OpenTuiSubscription.onPaste<M>((event) => {
		if (event.defaultPrevented) return
		const next = secretStep(options, "insert", event.text)
		return next === options ? undefined : options.onInput(next)
	}, { preventDefault: true })]
}

export const passwordItems = <M>(h: LabelOwner, options: PasswordInputOptions<M>): Action<M>[] => [
	{ id: "secret", label: options.label, x: 0, y: 0, control: true, disabled: !!options.disabled, onSubmit: options.onSubmit,
		onControlKey: (event) => {
			if (event.meta || event.option || event.ctrl && event.key !== "a") return
			const key = event.ctrl ? "selectAll" : ["left", "right", "home", "end", "backspace", "delete"].includes(event.key) ? event.key : "insert"
			const next = secretStep(options, key, event.sequence, event.shift)
			return next === options ? undefined : options.onInput(next)
		} },
	{ id: "reveal", label: t(h, options.shown ? "passwordInput.hide" : "passwordInput.show"), x: 0, y: 1, disabled: !!options.disabled, onPress: options.onToggleShown },
]
export const PasswordInput = <M>(h: OpenTui.H<M>, at: Cursor<M>, options: PasswordInputOptions<M>) => {
	const active = !options.disabled && at.focus.block === at.block && at.focus.level !== "block"
	const chars = Array.from(Redacted.value(options.value), (c) => active && options.shown && !/\p{Cc}/u.test(c) ? c : "•")
	const editing = active && hot(at, "secret") && at.focus.level === "control"
	const a = bound(Math.min(options.cursor, options.anchor), chars.length)
	const b = bound(Math.max(options.cursor, options.anchor), chars.length)
	if (editing) {
		if (a !== b) chars.splice(b, 0, "⟧")
		chars.splice(a, 0, a === b ? "│" : "⟦")
	}
	const hint = options.error ?? options.description
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		passwordItems(h, options).map((item) => item.control ? h.box.key(item.id).title(item.label)
			.style({ border: true, borderColor: active && hot(at, item.id) ? tone.accent : tone.line }).children(h.text.style({ selectable: false }).children(chars.join("")))
			: actionRow(h, at, item, item.label)),
		!!hint && h.text.style({ fg: options.error ? tone.danger : tone.muted }).children(hint))
}
