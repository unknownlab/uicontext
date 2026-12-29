import type * as Native from "@effect/ui-native/Native"
import { Image } from "@effect/ui-native/kit/Image"
import { avatarBusy, avatarTransfer, type AvatarDraft, type AvatarTransfer, type AvatarUploadProps, defaultAccept } from "../upload/AvatarUpload.core.ts"
import { describeAccept } from "../domain/Upload.ts"
import { initials } from "../domain/Format.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { avatarUploadLabels } from "../locale/en/avatarUpload.ts"
import { uploadWords } from "../upload/words.ts"
import { Button } from "./Button.ts"
import { ImageCrop } from "./ImageCrop.ts"
import { themeOf } from "./Theme.ts"

export { avatarPick, avatarTransfer } from "../upload/AvatarUpload.core.ts"
const { t } = labels(avatarUploadLabels)
export interface AvatarOptions<M> extends AvatarUploadProps {
	readonly editing: AvatarDraft | null
	readonly error?: string
	readonly onChoose: M
	readonly onRemove: M
	readonly onEdit: (draft: AvatarDraft | null) => M
	readonly onSave: (transfer: AvatarTransfer) => M
}
export const avatarEditor = (button: typeof Button, crop: typeof ImageCrop) => <M>(h: Native.H<M>, props: AvatarOptions<M>) => {
	const theme = themeOf(h)
	const draft = props.editing
	const circle = props.shape !== "square"
	const size = props.size ?? 72
	const disabled = avatarBusy(props)
	const locale = props.locale ?? localeRead(h)?.locale
	const hint = describeAccept(props.accept ?? defaultAccept, locale, uploadWords(h, locale))
	const transfer = draft && avatarTransfer(props, draft)
	const status = props.disabledReason ?? props.error ?? (props.outcome?._tag === "Refused" ? props.outcome.reason : props.outcome?._tag === "Pending" ? t(h, props.outcome.request === "remove" ? "avatarUpload.removing" : "avatarUpload.saving") : null)
	const label = t(h, "avatarUpload.labelOfName", { label: props.label, name: props.name })
	return h.view.prop("role", "group").prop("testID", props.id).prop("accessibilityLabel", label).style({ gap: theme.space.sm }).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
		draft ? crop(h, { label: t(h, circle ? "avatarUpload.cropYourPhoto" : "avatarUpload.cropTheLogo"), shape: circle ? "circle" : "rect", src: draft.src,
			frameWidth: 216, natural: draft, disabled, value: draft.area, onCrop: (area) => props.onEdit({ ...draft, area }) }) :
			h.view.style({ width: size, height: size, overflow: "hidden", borderRadius: circle ? size / 2 : theme.corner.control, alignItems: "center", justifyContent: "center", backgroundColor: theme.color.panel }).children(
				props.src ? Image(h, { source: props.src }).style({ width: size, height: size, resizeMode: "cover" }) : h.text.style({ ...theme.type.section, color: theme.color.fg }).children(initials(props.name))),
		!!status && h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.fg }).children(status),
		!draft && !!hint && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(hint),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm }).children(
			!draft && button(h, { label: t(h, props.src ? "avatarUpload.change" : "avatarUpload.upload"), disabled, onPress: props.onChoose }),
			!draft && !!props.src && button(h, { label: t(h, "avatarUpload.remove"), disabled, emphasis: "ghost", onPress: props.onRemove }),
			!!transfer && button(h, { label: t(h, "avatarUpload.save"), onPress: props.onSave(transfer) }),
			!!draft && button(h, { label: t(h, "avatarUpload.cancel"), disabled: props.outcome?._tag === "Pending", emphasis: "ghost", onPress: props.onEdit(null) })))
}
export const AvatarUpload = avatarEditor(Button, ImageCrop)
