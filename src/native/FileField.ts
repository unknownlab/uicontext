import type * as Native from "@effect/ui-native/Native"
import { fileFieldMeta, fileFieldPrompt, type FileFieldOptions } from "../upload/FileField.core.ts"
import { uploadFraction, uploadStatus } from "../domain/Upload.ts"
import { labels } from "../locale/labels.ts"
import { fileFieldLabels } from "../locale/en/fileField.ts"
import { Button } from "./Button.ts"
import { Progress } from "./Progress.ts"
import { themeOf } from "./Theme.ts"

export { checkFileField, FileFieldProps } from "../upload/FileField.core.ts"
const { t } = labels(fileFieldLabels)
export const fileEditor = (button: typeof Button, progress: typeof Progress = Progress) => <M>(h: Native.H<M>, props: FileFieldOptions<M>) => {
	const theme = themeOf(h)
	const { label, choose, full, hint, locale } = fileFieldPrompt(h, props)
	const invalid = props.field?.["aria-invalid"] === "true" || !!props.refused?.length
	return h.view.prop("role", "group").prop("accessibilityLabel", label).prop("testID", props.field?.id).style({ gap: theme.space.sm }).children(
		h.text.style({ ...theme.type.control, color: invalid ? theme.color.danger : theme.color.fg }).children(label),
		button(h, { label: choose, accessibilityLabel: `${choose}: ${label}`, onPress: props.onChoose, disabled: !!props.disabled || full }),
		!!hint && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(hint),
		props.value.map((file) => {
			const status = uploadStatus(file)
			const failed = status === "failed"
			return h.view.key(`file:${file.id}`).style({ gap: theme.space.xs }).children(
				h.text.style({ ...theme.type.body, color: theme.color.fg }).children(file.name),
				h.text.prop("role", failed ? "alert" : "status").style({ ...theme.type.meta, color: failed ? theme.color.danger : theme.color.muted }).children(fileFieldMeta(h, file, locale)),
				(status === "uploading" || status === "paused") && progress(h, { label: file.name, hideLabel: true, showValue: false, value: uploadFraction(file), max: 1 }),
				h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
					failed && button(h, { label: t(h, "fileField.retry"), accessibilityLabel: t(h, "fileField.retryName", { name: file.name }),
						disabled: props.disabled, onPress: props.onRetry(file.id) }),
					button(h, { label: t(h, "fileField.remove"), accessibilityLabel: t(h, "fileField.removeName", { name: file.name }), emphasis: "ghost",
						disabled: props.disabled, onPress: props.onRemove(file.id) })))
		}),
		props.refused?.map(({ message }, i) => h.text.key(`refusal:${i}`).prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(message)))
}
export const FileField = fileEditor(Button)
