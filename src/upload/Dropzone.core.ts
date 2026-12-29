import { Schema } from "effect"
import { checkFiles, UploadAccept, type UploadRefusal } from "../domain/Upload.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { uploadWords } from "./words.ts"
export const DropzoneProps = /* @__PURE__ */ Schema.Struct({
	/** what the files are for, as a name for the zone: "Upload receipts" */
	label: Schema.String,
	/** the line in the zone; "Drop files here or choose them" by default */
	prompt: Schema.optional(Schema.String),
	/** the rules files must pass */
	accept: Schema.optional(UploadAccept),
	/** take several files at once; true unless `accept.maxFiles` is 1 */
	multiple: Schema.optional(Schema.Boolean),
	/** how many files are already added, for `accept.maxFiles` */
	count: Schema.optional(Schema.Number),
	/** take drops and pastes anywhere on the page, and cover it while files are dragged over */
	page: Schema.optional(Schema.Boolean),
	/** why files can't be added now ("Uploads are off for guests"); takes nothing while set */
	disabledReason: Schema.optional(Schema.NullOr(Schema.String)),
	/** `sm` is a one-line strip for tight spaces: a ticket's reply box, a table's empty state */
	size: Schema.optional(Schema.Literals(["md", "sm"])),
	locale: Schema.optional(Schema.String),
})
export type DropzoneProps = typeof DropzoneProps.Type

export interface DropOptions<M> extends DropzoneProps {
	readonly over?: boolean
	readonly refused?: readonly UploadRefusal[]
	readonly onChoose: M
}

/** Feed both the GPUI window's drop event and the native file chooser through this admission step. */
export const checkDropzone = <F extends { readonly name: string; readonly size: number; readonly type: string }>(h: LabelOwner, props: DropzoneProps, files: readonly F[], locale = props.locale) => {
	const single = props.multiple === false || props.accept?.maxFiles === 1
	const given = props.disabledReason != null ? [] : single && props.accept?.maxFiles === undefined ? files.slice(0, 1) : files
	return checkFiles(given, props.accept, props.count ?? 0, locale, uploadWords(h, locale))
}
