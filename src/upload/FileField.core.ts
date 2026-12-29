import { Schema } from "effect"
import { checkFiles, UploadAccept, UploadItem, type UploadRefusal } from "../domain/Upload.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { uploadWords } from "./words.ts"
export const FileFieldProps = /* @__PURE__ */ Schema.Struct({
	/** the control's name, when no Form Field's label names it */
	label: Schema.optional(Schema.String),
	/** the attributes a Form Field hands its control: id, description and error wiring */
	field: Schema.optional(Schema.Struct({
		id: Schema.String,
		"aria-describedby": Schema.UndefinedOr(Schema.String),
		"aria-invalid": Schema.UndefinedOr(Schema.Literal("true")),
		"aria-labelledby": Schema.optional(Schema.UndefinedOr(Schema.String)),
	})),
	/** the chosen files, with their upload's progress and Outcome when they upload at once */
	value: Schema.Array(UploadItem),
	accept: Schema.optional(UploadAccept),
	/** take several files; one by default */
	multiple: Schema.optional(Schema.Boolean),
	/** the text in the empty field; the accepted types and size by default */
	placeholder: Schema.optional(Schema.String),
	disabled: Schema.optional(Schema.Boolean),
	locale: Schema.optional(Schema.String),
})
export type FileFieldProps = typeof FileFieldProps.Type

export interface PickedFile { readonly name: string; readonly size: number; readonly type: string }
/** Retain host handles on accepted items. Refusals only expose display metadata. */
export const checkFileField = <F extends PickedFile>(h: LabelOwner, props: FileFieldProps, files: readonly F[], locale = props.locale) => {
	const multiple = props.multiple === true
	return checkFiles(props.disabled ? [] : multiple ? files : files.slice(0, 1), props.accept, multiple ? props.value.length : 0, locale, uploadWords(h, locale))
}

export interface FileFieldOptions<M> extends FileFieldProps {
	readonly refused?: readonly UploadRefusal[]
	readonly onChoose: M
	readonly onRetry: (id: string) => M
	readonly onRemove: (id: string) => M
}
