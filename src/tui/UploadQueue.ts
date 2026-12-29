import type { OpenTui } from "@effect/ui-opentui"
import { actionsFor, queueSummary, uploadMeta, UploadQueueMessage as Msg, type UploadQueueProps } from "../upload/UploadQueue.core.ts"
import { type LabelOwner, labels, localeRead } from "../locale/labels.ts"
import { uploadQueueLabels } from "../locale/en/uploadQueue.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(uploadQueueLabels)
export const uploadItems = <M>(h: LabelOwner, props: UploadQueueProps, send: (msg: Msg) => M) => {
	const locale = props.locale ?? localeRead(h)?.locale
	const totals = queueSummary(h, props.files, locale)
	const items: Action<M>[] = []
	const add = (id: string, label: string, message: Msg) => items.push({ id, label, x: 0, y: items.length, activate: () => send(message) })
	if (totals.failed > 1) add("retryAll", t(h, "uploadQueue.retryAll"), Msg.ClickedRetryFailed())
	if (totals.done) add("clear", t(h, "uploadQueue.clearFinished"), Msg.ClickedClearDone())
	for (const file of props.files) {
		const { name, id } = file
		const actions = actionsFor(file, !!props.pausable)
		const meta = uploadMeta(h, file, locale)
		const action = (key: keyof typeof actions, msg: Msg) => {
			if (actions[key]) add(`${key}:${id}`, `${t(h, `uploadQueue.${key}Name`, { name })} · ${meta}`, msg)
		}
		action("retry", Msg.ClickedRetry({ id }))
		action("pause", Msg.ClickedPause({ id }))
		action("resume", Msg.ClickedResume({ id }))
		action("cancel", Msg.ClickedCancel({ id }))
		action("remove", Msg.ClickedRemove({ id }))
	}
	return { label: props.label, items, summary: props.hideSummary ? null : totals.summary }
}
export const UploadQueue = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof uploadItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(h.text.children(list.label),
		!!list.summary && h.text.style({ fg: tone.muted }).children(list.summary), actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible))
