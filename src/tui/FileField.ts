import type { OpenTui } from "@effect/ui-opentui"
import { fileFieldMeta, fileFieldPrompt, type FileFieldOptions } from "../upload/FileField.core.ts"
import { uploadStatus } from "../domain/Upload.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { fileFieldLabels } from "../locale/en/fileField.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export { checkFileField } from "../upload/FileField.core.ts"
const { t } = labels(fileFieldLabels)
export const fileItems = <M>(h: LabelOwner, props: FileFieldOptions<M>) => {
	const disabled = !!props.disabled
	const prompt = fileFieldPrompt(h, props)
	const items: Action<M>[] = [{ id: "choose", x: 0, y: 0, disabled: disabled || prompt.full, onPress: props.onChoose, label: prompt.choose }]
	for (const file of props.value) {
		const name = `${file.name} · ${fileFieldMeta(h, file, prompt.locale)}`
		if (uploadStatus(file) === "failed") items.push({ id: `retry:${file.id}`, x: 0, y: items.length, disabled,
			label: t(h, "fileField.retryName", { name }), activate: () => props.onRetry(file.id) })
		items.push({ id: `remove:${file.id}`, x: 0, y: items.length, disabled, label: t(h, "fileField.removeName", { name }), activate: () => props.onRemove(file.id) })
	}
	return { props, items, ...prompt }
}
export const FileField = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof fileItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(h.text.style({ fg: list.props.field?.["aria-invalid"] || list.props.refused?.length ? tone.danger : tone.fg }).children(list.label),
		!!list.hint && h.text.style({ fg: tone.muted }).children(list.hint),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible),
		list.props.refused?.map(({ message }, i) => h.text.key(String(i)).style({ fg: tone.danger }).children(message)))
