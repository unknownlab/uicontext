import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { formatBytes, formatTimeLeft, UploadItem, uploadStatus, uploadTotals } from "../domain/Upload.ts"
import { localeSource } from "../locale/key.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { uploadQueueLabels } from "../locale/en/uploadQueue.ts"
import { themeSource } from "../theme/key.ts"
import { uploadWords } from "./words.ts"

const { t } = labels(uploadQueueLabels)

export const UploadQueueMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ClickedPause: { id: Schema.String },
	ClickedResume: { id: Schema.String },
	ClickedCancel: { id: Schema.String },
	ClickedRetry: { id: Schema.String },
	ClickedRemove: { id: Schema.String },
	ClickedRetryFailed: {},
	ClickedClearDone: {},
})
export type UploadQueueMessage = typeof UploadQueueMessage.Type

export const UploadQueueEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** stop sending the file, keeping what's sent so the app can go on later */
	RequestedPause: { id: Schema.String },
	/** go on with a paused file */
	RequestedResume: { id: Schema.String },
	/** stop the file and drop it */
	RequestedCancel: { id: Schema.String },
	/** send a failed file again */
	RequestedRetry: { id: Schema.String },
	/** take a finished or failed file off the list */
	RequestedRemove: { id: Schema.String },
	/** take every finished file off the list */
	RequestedClearDone: {},
})

export const UploadQueueProps = /* @__PURE__ */ Schema.Struct({
	/** what's being uploaded, as the list's name: "Receipts" */
	label: Schema.String,
	/** every file with its progress and Outcome; the app keeps the list */
	files: Schema.Array(UploadItem),
	/** the transfer can go on from where it stopped: offer Pause */
	pausable: Schema.optional(Schema.Boolean),
	/** hide the line over the list; for one or two files in a form */
	hideSummary: Schema.optional(Schema.Boolean),
	locale: Schema.optional(Schema.String),
})
export type UploadQueueProps = typeof UploadQueueProps.Type

export const queueSummary = (from: LabelOwner, files: ReadonlyArray<UploadItem>, locale?: string) => ({
	...uploadTotals(files, locale, uploadWords(from, locale)),
	working: files.some((file) => {
		const status = uploadStatus(file)
		return status === "uploading" || status === "queued"
	}),
})

export const uploadMeta = (from: LabelOwner, item: UploadItem, locale?: string) => {
	const words = uploadWords(from, locale)
	const size = formatBytes(item.size, locale)
	const sent = t(from, "uploadQueue.sentOf", { sent: formatBytes(item.loaded ?? 0, locale), size })
	switch (uploadStatus(item)) {
		case "queued": return t(from, "uploadQueue.waiting", { size })
		case "uploading": {
			const left = item.rate !== undefined && item.rate > 0 ? formatTimeLeft((item.size - (item.loaded ?? 0)) / item.rate, words) : ""
			return [sent, left].filter((part) => part !== "").join(" · ")
		}
		case "paused": return t(from, "uploadQueue.paused", { sent })
		case "done": return size
		case "failed": return item.outcome?._tag === "Refused" ? item.outcome.reason : words.say("upload.couldntUpload")
	}
}

// A transfer can finish between drawing a control and receiving its press. Check the latest
// snapshot, not just the visible buttons. Only the owner changes the actual transfer state.
export const actionsFor = (file: UploadItem, pausable: boolean) => {
	const status = uploadStatus(file)
	const finished = status === "done" || status === "failed"
	return { pause: pausable && status === "uploading", resume: status === "paused", retry: status === "failed", remove: finished, cancel: !finished }
}

const allows = (props: UploadQueueProps, id: string, action: keyof ReturnType<typeof actionsFor>) => {
	const file = props.files.find((f) => f.id === id)
	return file !== undefined && actionsFor(file, props.pausable === true)[action]
}

const definition = /* @__PURE__ */ Component.define({
	name: "UploadQueue", props: UploadQueueProps, model: Schema.Struct({}), message: UploadQueueMessage,
	events: UploadQueueEvents, reads: { locale: localeSource, theme: themeSource },
})
export const UploadQueueLogic = /* @__PURE__ */ definition.logic({
	init: () => ({}),
	update: {
		ClickedPause: ($, { id }) => allows($.props, id, "pause") ? $.emit(UploadQueueEvents.RequestedPause({ id })) : $.model,
		ClickedResume: ($, { id }) => allows($.props, id, "resume") ? $.emit(UploadQueueEvents.RequestedResume({ id })) : $.model,
		ClickedCancel: ($, { id }) => allows($.props, id, "cancel") ? $.emit(UploadQueueEvents.RequestedCancel({ id })) : $.model,
		ClickedRetry: ($, { id }) => allows($.props, id, "retry") ? $.emit(UploadQueueEvents.RequestedRetry({ id })) : $.model,
		ClickedRemove: ($, { id }) => allows($.props, id, "remove") ? $.emit(UploadQueueEvents.RequestedRemove({ id })) : $.model,
		ClickedRetryFailed: ($) => {
			const [first, ...rest] = $.props.files.filter((f) => uploadStatus(f) === "failed")
			if (first === undefined) return $.model
			return rest.reduce((step, file) => step.emit(UploadQueueEvents.RequestedRetry({ id: file.id })), $.emit(UploadQueueEvents.RequestedRetry({ id: first.id })))
		},
		ClickedClearDone: ($) => $.props.files.some((f) => uploadStatus(f) === "done") ? $.emit(UploadQueueEvents.RequestedClearDone()) : $.model,
	},
})
