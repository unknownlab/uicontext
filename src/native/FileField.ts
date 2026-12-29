import type * as Native from "@effect/ui-native/Native"
import type { FileFieldOptions } from "../upload/FileField.core.ts"
import { describeAccept, uploadStatus } from "../domain/Upload.ts"
import { uploadWords } from "../upload/words.ts"
import { uploadMeta } from "../upload/UploadQueue.core.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { fileFieldLabels } from "../locale/en/fileField.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export { checkFileField, FileFieldProps } from "../upload/FileField.core.ts"
const { t } = labels(fileFieldLabels)
export const fileEditor = (button: typeof Button) => <M>(h: Native.H<M>, props: FileFieldOptions<M>) => {
	const theme = themeOf(h)
	const locale = props.locale ?? localeRead(h)?.locale
	const full = !!props.multiple && props.accept?.maxFiles !== undefined && props.value.length >= props.accept.maxFiles
	const label = props.label ?? t(h, "fileField.chosenFiles")
	const hint = describeAccept(props.accept, locale, uploadWords(h, locale))
	return h.view.prop("role", "group").prop("accessibilityLabel", label).prop("testID", props.field?.id).style({ gap: theme.space.sm }).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).children(label),
		button(h, { label: t(h, props.multiple ? props.value.length ? "fileField.addMore" : "fileField.chooseFiles" : "fileField.chooseFile"),
			onPress: props.onChoose, disabled: !!props.disabled || full }),
		props.value.length === 0 && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(props.placeholder ?? t(h, props.multiple ? "fileField.noFilesChosen" : "fileField.noFileChosen")),
		!!hint && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(hint),
		props.value.map((file) => h.view.key(file.id).style({ gap: theme.space.xs }).children(
			h.text.style({ ...theme.type.body, color: theme.color.fg }).children(file.name),
			h.text.prop("role", uploadStatus(file) === "failed" ? "alert" : "status").style({ ...theme.type.meta, color: theme.color.muted }).children(uploadMeta(h, file, locale)),
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				uploadStatus(file) === "failed" && button(h, { label: t(h, "fileField.retry"), accessibilityLabel: t(h, "fileField.retryName", { name: file.name }),
					disabled: props.disabled, onPress: props.onRetry(file.id) }),
				button(h, { label: t(h, "fileField.remove"), accessibilityLabel: t(h, "fileField.removeName", { name: file.name }), emphasis: "ghost",
					disabled: props.disabled, onPress: props.onRemove(file.id) })))),
		props.refused?.map(({ message }, i) => h.text.key(`refusal:${i}`).prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(message)))
}
export const FileField = fileEditor(Button)
