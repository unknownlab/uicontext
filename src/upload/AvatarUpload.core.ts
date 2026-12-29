import { Schema } from "effect"
import { Outcome } from "../domain/Outcome.ts"
import { checkFiles, UploadAccept } from "../domain/Upload.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { uploadWords } from "./words.ts"
import { type CropArea, roundArea, type Size } from "./crop.ts"
import { currentArea } from "./ImageCrop.core.ts"

export const AvatarUploadProps = /* @__PURE__ */ Schema.Struct({
	/** whose picture: a person's or a workspace's name, for the initials and the alt text */
	name: Schema.String,
	/** a stable id, which picks the initials' color */
	id: Schema.optional(Schema.String),
	/** the stored picture's URL, or null for initials */
	src: Schema.NullOr(Schema.String),
	/** what it is: "Profile photo", "Workspace logo" */
	label: Schema.String,
	/** a circle for a person, a rounded square for a workspace or an app; circle by default */
	shape: Schema.optional(Schema.Literals(["circle", "square"])),
	/** the picture's size on the page, in px; 64 by default */
	size: Schema.optional(Schema.Number),
	/** what pictures it takes; PNG, JPG, WebP or GIF up to 10 MB by default */
	accept: Schema.optional(UploadAccept),
	/** the saved file's width and height in px; 512 by default */
	output: Schema.optional(Schema.Number),
	/** the app's answer to the latest save ("save") or removal ("remove") */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
	/** why the picture can't be changed now; the buttons hide and this shows */
	disabledReason: Schema.optional(Schema.NullOr(Schema.String)),
	locale: Schema.optional(Schema.String),
})
export type AvatarUploadProps = typeof AvatarUploadProps.Type
export const defaultAccept: UploadAccept = {
	types: ["image/png", "image/jpeg", "image/webp", "image/gif"],
	typeLabel: "PNG, JPG, WebP or GIF",
	typeNoun: "a picture we can show",
	maxSize: 10 * 1024 * 1024,
}

/** Size and crop coordinates refer to the same orientation-corrected source. The owner
 * retains the previous image until its encoder and upload have both succeeded. */
export interface AvatarDraft extends Size {
	readonly src: string
	readonly area: CropArea | null
}
export interface AvatarTransfer {
	readonly src: string
	readonly area: CropArea
	readonly output: number
}
export const avatarBusy = (props: AvatarUploadProps) => props.outcome?._tag === "Pending" || props.disabledReason != null
export const avatarPick = (h: LabelOwner, props: AvatarUploadProps, file: { name: string; size: number; type: string }, image: Size & { src: string }) => {
	if (avatarBusy(props)) return null
	const checked = checkFiles([file], props.accept ?? defaultAccept, 0, props.locale, uploadWords(h, props.locale))
	if (checked.refused.length) return { error: checked.refused[0]?.message }
	if (!image.src || !(image.width > 0 && image.height > 0)) return null
	return { editing: { ...image, area: null } }
}
export const avatarTransfer = (props: AvatarUploadProps, draft: AvatarDraft): AvatarTransfer | null => {
	if (avatarBusy(props) || !(draft.width > 0 && draft.height > 0)) return null
	const area = currentArea(draft, { src: draft.src, label: props.label, value: draft.area })
	return { src: draft.src, area: roundArea(draft, area), output: Math.max(1, Math.round(props.output ?? 512)) }
}
