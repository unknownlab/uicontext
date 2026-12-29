import type { OpenTui } from "@effect/ui-opentui"
import type { LabelOwner } from "../locale/labels.ts"
import { type RecordFileControls, recordFileControls } from "../RecordFileControls.ts"
import type { RecordFilesModel, RecordFilesProps } from "../RecordFiles.core.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export { initialFiles, recordFileStep, RecordFilesMessage, RecordFilesModel, RecordFilesProps } from "../RecordFiles.core.ts"
export { filePickerLayer } from "../FilePicker.core.ts"

export const recordFileItems = <M>(h: LabelOwner, props: RecordFilesProps, model: RecordFilesModel, controls: RecordFileControls<M>) => {
	const { label, busy, add, problem, rows, empty } = recordFileControls(h, props, model, controls)
	const items: Action<M>[] = []
	const append = (id: string, label: string, activate: () => M, disabled = false) =>
		items.push({ id, label, activate, disabled, x: 0, y: items.length })
	if (problem) append("dismiss", problem.label, problem.activate)
	if (add) append("add", add.label, add.activate, busy)
	for (const { file, meta, open, remove } of rows) {
		append(`open:${file.id}`, `${file.name} · ${meta}`, open)
		if (remove) append(`remove:${file.id}`, remove.label, remove.activate, busy)
	}
	return { label, items, problem, empty }
}

export const RecordFiles = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof recordFileItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.children(list.label),
		!!list.empty && h.text.style({ fg: tone.muted }).children(list.empty),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible),
		list.problem && h.text.style({ fg: tone.danger }).children(list.problem.message))
