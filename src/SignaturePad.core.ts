import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { themeSource } from "./theme/key.ts"
import { localeSource } from "./locale/key.ts"
export const Stroke = /* @__PURE__ */ Schema.Array(Schema.Tuple([Schema.Number, Schema.Number]))
export type Stroke = typeof Stroke.Type

/** An SVG path through every stroke, in the pad's 600 by 200 box: smooth curves through the midpoints. */
export const signaturePath = (strokes: ReadonlyArray<Stroke>): string =>
	strokes
		.map((s) => {
			const [first] = s
			if (first === undefined) return ""
			if (s.length === 1) return `M${first[0]} ${first[1]}l0.1 0`
			let d = `M${first[0]} ${first[1]}`
			for (let i = 1; i < s.length - 1; i++) {
				const [x, y] = s[i]!
				const [nx, ny] = s[i + 1]!
				d += `Q${x} ${y} ${Math.round(((x + nx) / 2) * 10) / 10} ${Math.round(((y + ny) / 2) * 10) / 10}`
			}
			const last = s.at(-1)!
			return `${d}L${last[0]} ${last[1]}`
		})
		.join("")

const PadEvent = /* @__PURE__ */ Schema.Union([
	Schema.TaggedStruct("Began", { x: Schema.Number, y: Schema.Number }),
	Schema.TaggedStruct("Moved", { x: Schema.Number, y: Schema.Number }),
	Schema.TaggedStruct("Ended", {}),
])
export type PadEvent = typeof PadEvent.Type

export const SignaturePadProps = /* @__PURE__ */ Schema.Struct({
	/** names the pad's parts on the page; "signature" by default */
	id: Schema.optional(Schema.String),
	/** what's being signed for, above the pad: "Signature" */
	label: Schema.String,
	/** under the pad: "By signing you agree to the terms above." */
	hint: Schema.optional(Schema.String),
	/** the signer's name, shown on the line and offered when typing */
	name: Schema.optional(Schema.String),
	disabled: Schema.optional(Schema.Boolean),
	/** says the pad must be signed */
	invalid: Schema.optional(Schema.Boolean),
})
export type SignaturePadProps = typeof SignaturePadProps.Type

export const SignaturePadEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the signature now: drawn strokes as a path in a 600 by 200 box, or a typed name; both empty when cleared */
	Changed: { mode: Schema.Literals(["draw", "type"]), path: Schema.String, text: Schema.String },
})

export const Message = /* @__PURE__ */ UiSchema.TaggedEnum({
	Measured: { width: Schema.Finite },
	Pen: { event: PadEvent },
	ClickedUndo: {},
	ClickedClear: {},
	PickedMode: { mode: Schema.Literals(["draw", "type"]) },
	Typed: { text: Schema.String },
})

const definition = /* @__PURE__ */ Component.define({
	name: "SignaturePad",
	props: SignaturePadProps,
	model: Schema.Struct({ width: Schema.Finite, mode: Schema.Literals(["draw", "type"]), strokes: Schema.Array(Stroke), drawing: Schema.Boolean, text: Schema.String }),
	message: Message,
	events: SignaturePadEvents,
	reads: { locale: localeSource, theme: themeSource },
})
export const SignaturePadLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ width: 300, mode: "draw" as const, strokes: [], drawing: false, text: "" }),
	update: {
		Measured: ($, { width }) => width > 0 && width !== $.model.width ? $.evolve({ width }) : $.model,
		Pen: ($, { event }) => {
			if ($.props.disabled === true || $.model.mode !== "draw") return $.model
			if (event._tag === "Began") return $.evolve({ drawing: true, strokes: (s) => [...s, [[event.x, event.y]]] })
			if (event._tag === "Moved") {
				if (!$.model.drawing) return $.model
				return $.evolve({ strokes: (s) => s.map((stroke, i) => (i === s.length - 1 ? [...stroke, [event.x, event.y] as const] : stroke)) })
			}
			if (!$.model.drawing) return $.model
			return $.evolve({ drawing: false }).emit(SignaturePadEvents.Changed({ mode: "draw", path: signaturePath($.model.strokes), text: "" }))
		},
		ClickedUndo: ($) => {
			if ($.props.disabled || $.model.mode !== "draw" || !$.model.strokes.length) return $.model
			const strokes = $.model.strokes.slice(0, -1)
			return $.evolve({ strokes, drawing: false }).emit(SignaturePadEvents.Changed({ mode: "draw", path: signaturePath(strokes), text: "" }))
		},
		ClickedClear: ($) => $.props.disabled ? $.model : $.evolve({ strokes: [], text: "", drawing: false }).emit(SignaturePadEvents.Changed({ mode: $.model.mode, path: "", text: "" })),
		PickedMode: ($, { mode }) => {
			if ($.props.disabled || mode === $.model.mode) return $.model
			const text = mode === "type" && $.model.text === "" ? ($.props.name ?? "") : $.model.text
			return $.evolve({ mode, text, drawing: false }).emit(SignaturePadEvents.Changed({ mode, path: mode === "draw" ? signaturePath($.model.strokes) : "", text: mode === "type" ? text : "" }))
		},
		Typed: ($, { text }) => $.props.disabled || $.model.mode !== "type" ? $.model : $.evolve({ text }).emit(SignaturePadEvents.Changed({ mode: "type", path: "", text: text.trim() })),
	},
})
