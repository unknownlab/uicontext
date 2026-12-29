import * as Native from "@effect/ui-native/Native"
import { formatNumber } from "../domain/Format.ts"
import { uploadFraction, uploadStatus } from "../domain/Upload.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { uploadQueueLabels } from "../locale/en/uploadQueue.ts"
import { actionsFor, queueSummary, uploadMeta, UploadQueueLogic, UploadQueueMessage as Msg } from "../upload/UploadQueue.core.ts"
import { Button } from "./Button.ts"
import { Progress } from "./Progress.ts"
import { themeOf } from "./Theme.ts"

export { UploadQueueEvents, UploadQueueProps } from "../upload/UploadQueue.core.ts"
export type { UploadItem } from "../domain/Upload.ts"
export { AddPickedUploads, ChangePickedUpload, ClearDonePickedUploads, makePickedUploads, pickedUploadsLayer,
	PickedUploads, type PickedTransport, PickedUpload, UploadFailed, WatchPickedUploads } from "../upload/PickedUploads.ts"

const { t } = labels(uploadQueueLabels)

/** Pass transfer snapshots, not file contents. The owner maps each id to its picked URI and
 * updates loaded, rate, paused and outcome from its transport, including after cancellation. */
export const transferQueue = (button: typeof Button, progress: typeof Progress) => Native.component(UploadQueueLogic).make({
	view: (h) => {
		const theme = themeOf(h)
		const files = h.props.files
		const label = h.props.label
		const locale = h.props.locale ?? localeRead(h)?.locale
		const totals = queueSummary(h, files, locale)
		const row = { flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm } as const
		const text = { ...theme.type.control, color: theme.color.fg }
		return h.view.prop("role", "list").prop("accessibilityLabel", label).style({ gap: theme.space.md, alignSelf: "stretch" }).children(
			!h.props.hideSummary && files.length > 0 && h.view.key("summary").style({ gap: theme.space.sm }).children(
				h.text.style(text).children(totals.summary, totals.failed > 0 && t(h, "uploadQueue.formatnumberFailed", { formatNumber: formatNumber(totals.failed, locale) })),
				totals.working && progress(h, { label, hideLabel: true, showValue: false, value: totals.fraction, max: 1 }),
				(totals.failed > 1 || totals.done > 0) && h.view.style(row).children(
					totals.failed > 1 && button(h, { label: t(h, "uploadQueue.retryAll"), onPress: Msg.ClickedRetryFailed() }),
					totals.done > 0 && button(h, { label: t(h, "uploadQueue.clearFinished"), emphasis: "ghost", onPress: Msg.ClickedClearDone() }),
				),
			),
			files.map((item) => {
				const { id, name } = item
				const status = uploadStatus(item)
				const actions = actionsFor(item, h.props.pausable === true)
				const action = (key: keyof typeof actions, onPress: Msg) => actions[key] && button(h, {
					label: t(h, `uploadQueue.${key}`), accessibilityLabel: t(h, `uploadQueue.${key}Name`, { name }),
					emphasis: key === "cancel" || key === "remove" ? "ghost" : "outline", onPress,
				}).key(key)
				return h.view.key(`file:${id}`).prop("role", "listitem").style({ gap: theme.space.sm, paddingTop: theme.space.md,
					borderTopWidth: theme.stroke.hairline, borderColor: theme.color.line }).children(
					h.text.style(text).children(name),
					h.text.prop("accessibilityLiveRegion", status === "failed" ? "polite" : "none")
						.style({ ...theme.type.meta, color: status === "failed" ? theme.color.danger : theme.color.muted })
						.children(status === "done" && `${t(h, "uploadQueue.uploaded")} · `, uploadMeta(h, item, locale)),
					(status === "uploading" || status === "paused") && progress(h, { label: name, hideLabel: true, value: item.size <= 0 && status === "uploading" ? null : uploadFraction(item), max: 1 }),
					h.view.style(row).children(action("retry", Msg.ClickedRetry({ id })), action("pause", Msg.ClickedPause({ id })),
						action("resume", Msg.ClickedResume({ id })), action("cancel", Msg.ClickedCancel({ id })), action("remove", Msg.ClickedRemove({ id }))),
				)
			}),
		)
	},
})

export const UploadQueue = transferQueue(Button, Progress)
