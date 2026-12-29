import type * as Native from "@effect/ui-native/Native"
import { type RecordFileControls, recordFileControls } from "../../RecordFileControls.ts"
import { isPicture, type RecordFilesModel, type RecordFilesProps } from "../../RecordFiles.core.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopThumbnailTile } from "./ThumbnailTile.ts"

export { initialFiles, recordFileStep, RecordFilesMessage, RecordFilesModel, RecordFilesProps } from "../../RecordFiles.core.ts"
export { filePickerLayer } from "../../FilePicker.core.ts"

export const DesktopRecordFiles = <M>(h: Native.H<M>, props: RecordFilesProps, model: RecordFilesModel, controls: RecordFileControls<M>) => {
	const { type, space, color } = themeOf(h)
	const { label, busy, add, problem, rows, empty } = recordFileControls(h, props, model, controls)
	const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm } as const
	return h.view.prop("role", "group").prop("accessibilityLabel", label).style({ gap: space.sm }).children(
		add && DesktopButton(h, { label: add.label, disabled: busy, onPress: add.activate(), testID: `add:${props.id}` }),
		problem && h.view.style(row).children(
			h.text.prop("role", "alert").style({ ...type.body, color: color.danger, flexShrink: 1 }).children(problem.message),
			DesktopButton(h, { label: problem.label, onPress: problem.activate() })),
		!!empty && h.text.style({ ...type.body, color: color.muted }).children(empty),
		rows.map(({ file, meta, open, remove }) => h.view.key(`file:${file.id}`).style(row).children(
			isPicture(file) ? h.view.style({ width: 160, flexShrink: 1 }).children(DesktopThumbnailTile(h, {
				name: file.name, image: { src: file.uri }, meta, fit: "contain", onPress: open(),
			})) : h.view.style({ minWidth: 0, flexShrink: 1, alignItems: "flex-start" }).children(
				DesktopButton(h, { label: file.name, accessibilityLabel: `${file.name}, ${meta}`, emphasis: "ghost", onPress: open(), testID: `open:${file.id}` }),
				h.text.style({ ...type.meta, color: color.muted }).children(meta)),
			remove && DesktopButton(h, { label: remove.label, size: "sm", disabled: busy, onPress: remove.activate(), testID: `remove:${file.id}` }))),
	)
}
