import type { OpenTui } from "@effect/ui-opentui"
import { codeFrame, type CodeOptions } from "../CodeInput.core.ts"
import { labels } from "../locale/labels.ts"
import { codeInputLabels } from "../locale/en/codeInput.ts"
import { type Action, type Cursor, hot, point } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(codeInputLabels)
export const codeItem = <M>(options: CodeOptions<M>): Action<M> => ({ id: options.key ?? "code", label: codeFrame(options).label,
	x: 0, y: 0, control: true, disabled: !!options.disabled || !!options.readOnly })

/** Let the editor consume line breaks and indentation. Escape leaves control focus. */
export const CodeInput = <M>(h: OpenTui.H<M>, at: Cursor<M>, options: CodeOptions<M>) => {
	const { value, label, rows, locked, invalid, problems } = codeFrame(options)
	const id = options.key ?? "code"
	const picked = !locked && hot(at, id)
	const focus = at.move(point(at.focus, at.block, id, true))
	const wrapMode = options.wrap ? "char" : "none"
	return h.box.key(id).style({ flexDirection: "column", minWidth: 0 }).children(
		h.box.title(label).style({ border: true, borderColor: invalid ? tone.danger : picked ? tone.accent : tone.line, height: rows + 2 }).children(
			locked ? h.scrollbox.style({ flexGrow: 1 }).children(h.text.style({ wrapMode }).children(value))
				: h.textarea.style({ wrapMode, flexGrow: 1, textColor: tone.fg, focusedTextColor: tone.fg })
					.value(value).placeholder(options.placeholder ?? "").focused(picked && at.focus.level === "control")
					.on("mousedown", ({ button }) => button === 0 ? focus : undefined).on("focus", focus).on("input", ({ value }) => options.onInput(value))),
		problems.map(({ line, message, tone: severity }, i) => h.text.key(`${line}:${i}`).style({ fg: severity === "error" ? tone.danger : tone.warning })
			.children(t(h, severity === "error" ? "codeInput.error" : "codeInput.warning", { line, message }))))
}
