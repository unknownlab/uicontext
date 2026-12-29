import { fileMeta, inFlight, RecordFilesMessage as Msg, type RecordFile, type RecordFilesModel, type RecordFilesProps, refusal, shownFiles } from "./RecordFiles.core.ts"
import { type LabelOwner, labels, localeRead } from "./locale/labels.ts"
import { filePickerLabels } from "./locale/en/filePicker.ts"
import { recordFilesLabels } from "./locale/en/recordFiles.ts"

const { t } = labels(recordFilesLabels)
const picker = labels(filePickerLabels).t

/** The pane owns recordFileStep and runs its pick command with filePickerLayer. Opening a stored
 * attachment goes to the application, not to an implicit shell command or a browser URL. */
export interface RecordFileControls<M> {
	readonly send: (msg: Msg) => M
	readonly open: (file: RecordFile) => M
}

export const recordFileControls = <M>(h: LabelOwner, props: RecordFilesProps, model: RecordFilesModel, { send, open }: RecordFileControls<M>) => {
	const locale = props.locale ?? localeRead(h)?.locale
	const busy = inFlight(props, model) !== null || model.picking
	const failure = refusal(props, model)
	const problems = model.refused.map((r) => r.message)
	if (failure !== null) problems.push(failure)
	if (model.pickFailed) problems.push(t(h, "recordFiles.pickFailed"))
	const rows = shownFiles(props, model).map((file) => ({
		file, meta: [file.pending ? t(h, "recordFiles.adding") : "", fileMeta(file, locale)].filter(Boolean).join(" · "),
		open: () => open(file),
		remove: props.can.includes("remove") && !file.pending ? { label: t(h, "recordFiles.remove", { name: file.name }),
			activate: () => send(Msg.ClickedRemove({ file: file.id })) } : null,
	}))
	return {
		label: t(h, "recordFiles.list"), busy, rows,
		empty: !busy && rows.length === 0 ? t(h, "recordFiles.none") : "",
		add: props.can.includes("add") ? { label: model.picking ? picker(h, "filePicker.opening") : t(h, "recordFiles.add"),
			activate: () => send(Msg.PressedPick({ from: "files" })) } : null,
		problem: problems.length ? { message: problems.join(" "), label: t(h, "recordFiles.dismiss"), activate: () => send(Msg.ClickedDismiss()) } : null,
	}
}
