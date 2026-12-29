import * as Native from "@effect/ui-native/Native"
import { Message, SignaturePadLogic, signaturePath } from "../SignaturePad.core.ts"
import { labels } from "../locale/labels.ts"
import { signaturePadLabels } from "../locale/en/signaturePad.ts"
import { Button } from "./Button.ts"
import { Drawing, Shape } from "./Icon.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(signaturePadLabels)
type Msg = typeof Message.Type
interface Field {
	id: string
	label: string
	value: string
	disabled: boolean
	onChange: (text: string) => Msg
}
export const inkPoint = (width: number, x: number, y: number) => {
	const scale = 600 / Math.max(1, width)
	return { x: Math.min(600, Math.max(0, Math.round(x * scale * 10) / 10)), y: Math.min(200, Math.max(0, Math.round(y * scale * 10) / 10)) }
}
export const inkEditor = (button: typeof Button, input: (h: Native.H<Msg>, field: Field) => Native.NoTextInput<Msg>) => Native.component(SignaturePadLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const disabled = !!props.disabled
		const draw = model.mode === "draw"
		const empty = draw ? !model.strokes.length : !model.text.trim()
		const problem = props.invalid && empty
		const point = (_tag: "Began" | "Moved", p: Native.PointerPayload) => p.isPrimary && !disabled ? Message.Pen({ event: { _tag, ...inkPoint(model.width, p.offsetX, p.offsetY) } }) : undefined
		const end = (p: Native.PointerPayload) => p.isPrimary ? Message.Pen({ event: { _tag: "Ended" } }) : undefined
		const row = { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm } as const
		return h.view.prop("testID", props.id).style({ gap: theme.space.sm }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(props.label),
			h.view.prop("role", "group").prop("accessibilityLabel", t(h, "signaturePad.howToSign")).style(row).children(
				button(h, { label: "Draw", disabled, emphasis: draw ? "solid" : "outline", onPress: Message.PickedMode({ mode: "draw" }) }),
				button(h, { label: "Type", disabled, emphasis: draw ? "outline" : "solid", onPress: Message.PickedMode({ mode: "type" }) })),
			draw ? h.view.prop("testID", `${props.id ?? "signature"}-surface`).prop("accessibilityLabel", props.label).style({ alignSelf: "stretch", height: model.width / 3, overflow: "hidden", borderWidth: 1, borderColor: problem ? theme.color.danger : theme.color.lineStrong })
				.on("layout", ({ layout }) => Message.Measured({ width: layout.width }))
				.on("pointerDown", (p) => p.button === 0 ? point("Began", p) : undefined).on("pointerMove", (p) => point("Moved", p))
				.on("pointerUp", end).on("pointerLeave", end).on("pointerCancel", end).children(
					h.view.prop("pointerEvents", "none").children(Drawing(h, { grid: { width: 600, height: 200 }, width: model.width, height: model.width / 3 }, [
						Shape(h, { d: "M20 160H580", stroke: theme.color.lineStrong, strokeWidth: 1 }),
						empty ? null : Shape(h, { d: signaturePath(model.strokes), stroke: theme.color.fg, strokeWidth: 3, fill: "none" }),
					]))) : input(h, { id: props.id ?? "signature", label: t(h, "signaturePad.yourFullName"), value: model.text, disabled, onChange: (text) => Message.Typed({ text }) }),
			draw && !!props.name && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(props.name),
			(problem || !!props.hint) && h.text.style({ ...theme.type.meta, color: problem ? theme.color.danger : theme.color.muted }).children(problem ? t(h, "signaturePad.signHere") : props.hint ?? ""),
			h.view.style(row).children(draw && button(h, { label: t(h, "signaturePad.undo"), disabled: disabled || empty, onPress: Message.ClickedUndo() }),
				button(h, { label: t(h, "signaturePad.clear"), disabled: disabled || empty, onPress: Message.ClickedClear() })))
	},
})
export const SignaturePad = inkEditor(Button, TextField)
