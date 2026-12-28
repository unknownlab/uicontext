import * as Native from "@effect/ui-native/Native"
import { Effect, Option, Schema } from "effect"
import { Command, Component, Renderer } from "effect/ui"
import { fieldId, type FieldState } from "../forms/Form.core.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"

export * from "../forms/Form.core.ts"

const field = Native.ref("Form.control")
export const fieldRef = (form: string, path: string) => field.at(fieldId(form, path))

/** Resolve in the component that drew the fields. A path from a removed row or a previous
 * step must not move focus into another form. */
const Focus = Command.make("NativeForm.Focus", { args: { form: Schema.String, path: Schema.String } }, ({ form, path }) => Effect.gen(function* () {
	const node = yield* Renderer.Refs.use((refs) => refs.lookup(fieldRef(form, path)))
	const host = yield* Effect.serviceOption(Native.Host)
	if (Option.isSome(node) && Option.isSome(host)) host.value.focus(node.value)
	return Component.noop
}))
export const focusField = (form: string, path: string) => Focus.make({ form, path })

export interface FormFieldOptions<M> extends Omit<TextFieldOptions<M>, "value" | "error" | "required" | "inputRef"> {
	readonly form: string
	readonly field: FieldState
	readonly pending?: boolean | undefined
}

/** Bind a string control to `form.validate(state).field(path)`. Keep the encoded value,
 * not the decoded number or date, in the editor while the person types. */
export const FormField = <M>(h: Native.H<M>, options: FormFieldOptions<M>) => {
	const { form, field, pending } = options
	return TextField(h, { ...options, testID: options.testID ?? fieldId(form, field.path), inputRef: fieldRef(form, field.path),
		value: String(field.value ?? ""), required: field.required, disabled: pending || options.disabled,
		onSubmit: field.checking ? undefined : options.onSubmit, error: field.error })
}
