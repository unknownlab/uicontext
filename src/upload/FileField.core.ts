import { Schema } from "effect"
import { checkFiles, describeAccept, formatBytes, uploadFraction, uploadStatus, UploadAccept, UploadItem, type UploadRefusal } from "../domain/Upload.ts"
import { countLabel, type LabelOwner, labels, localeRead } from "../locale/labels.ts"
import { fileFieldLabels } from "../locale/en/fileField.ts"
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

const { t } = labels(fileFieldLabels)

/** A form selection isn't a queue: before submission an unstarted file just shows its size. */
export const fileFieldMeta = (h: LabelOwner, item: UploadItem, locale?: string) => {
	const status = uploadStatus(item)
	if (status === "failed") return item.outcome?._tag === "Refused" ? item.outcome.reason : uploadWords(h, locale).say("upload.couldntUpload")
	const progress = { percent: Math.round(uploadFraction(item) * 100), size: formatBytes(item.size, locale) }
	if (status === "uploading") return t(h, "fileField.percentOf", progress)
	if (status === "paused") return t(h, "fileField.percentOfPaused", progress)
	return progress.size
}

/** Single-file fields allow replacement. Only multiple selections fill up. */
export const fileFieldPrompt = (h: LabelOwner, props: FileFieldProps) => {
	const locale = props.locale ?? localeRead(h)?.locale
	const max = props.accept?.maxFiles
	const full = !!props.multiple && max !== undefined && props.value.length >= max
	const rules = describeAccept(props.accept, locale, uploadWords(h, locale))
	const hint = full ? t(h, "fileField.thatsTheMost", { files: countLabel(h, max, "file", locale) })
		: props.value.length ? rules : props.placeholder ?? (rules || t(h, props.multiple ? "fileField.noFilesChosen" : "fileField.noFileChosen"))
	const choose = t(h, props.multiple ? props.value.length ? "fileField.addMore" : "fileField.chooseFiles" : "fileField.chooseFile")
	return { label: props.label ?? t(h, "fileField.chosenFiles"), choose, full, hint, locale }
}

export interface PickedFile { readonly name: string; readonly size: number; readonly type: string }
/** Retain host handles on accepted items. Refusals only expose display metadata. */
export const checkFileField = <F extends PickedFile>(h: LabelOwner, props: FileFieldProps, files: readonly F[], locale = props.locale ?? localeRead(h)?.locale) => {
	const multiple = props.multiple === true
	return checkFiles(props.disabled ? [] : multiple ? files : files.slice(0, 1), props.accept, multiple ? props.value.length : 0, locale, uploadWords(h, locale))
}

export interface FileFieldOptions<M> extends FileFieldProps {
	readonly refused?: readonly UploadRefusal[]
	readonly onChoose: M
	readonly onRetry: (id: string) => M
	readonly onRemove: (id: string) => M
}
