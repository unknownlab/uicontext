import type { OpenTui } from "@effect/ui-opentui"
import type { FileFieldOptions } from "../upload/FileField.core.ts"
import { uploadStatus } from "../domain/Upload.ts"
import { uploadMeta } from "../upload/UploadQueue.core.ts"
import { type LabelOwner, labels, localeRead } from "../locale/labels.ts"
import { fileFieldLabels } from "../locale/en/fileField.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export { checkFileField } from "../upload/FileField.core.ts"
const { t } = labels(fileFieldLabels)
export const fileItems = <M>(h: LabelOwner, props: FileFieldOptions<M>) => {
	const disabled = !!props.disabled
	const full = !!props.multiple && props.value.length >= (props.accept?.maxFiles ?? Infinity)
	const items: Action<M>[] = [{ id: "choose", x: 0, y: 0, disabled: disabled || full, onPress: props.onChoose,
		label: t(h, props.multiple ? "fileField.chooseFiles" : "fileField.chooseFile") }]
	for (const file of props.value) {
		const name = `${file.name} · ${uploadMeta(h, file, props.locale ?? localeRead(h)?.locale)}`
		if (uploadStatus(file) === "failed") items.push({ id: `retry:${file.id}`, x: 0, y: items.length, disabled,
			label: t(h, "fileField.retryName", { name }), activate: () => props.onRetry(file.id) })
		items.push({ id: `remove:${file.id}`, x: 0, y: items.length, disabled, label: t(h, "fileField.removeName", { name }), activate: () => props.onRemove(file.id) })
	}
	return { props, items }
}
export const FileField = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof fileItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(h.text.children(list.props.label ?? t(h, "fileField.chosenFiles")),
		!list.props.value.length && !!list.props.placeholder && h.text.style({ fg: tone.muted }).children(list.props.placeholder),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible),
		list.props.refused?.map(({ message }, i) => h.text.key(String(i)).style({ fg: tone.danger }).children(message)))
