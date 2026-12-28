import { actionsFor, queueSummary, uploadMeta, UploadQueueLogic, UploadQueueMessage } from "./UploadQueue.core.ts"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { formatNumber } from "../domain/Format.ts"
import { uploadFraction, type UploadItem, uploadStatus } from "../domain/Upload.ts"
import { FileName } from "../FileList.ts"
import { KeepFocus } from "../KeepFocus.ts"
import { sx, visuallyHidden } from "../Sx.ts"
import { color, corner, density, font, leading, motion, space, stroke, weight } from "../tokens.stylex.ts"
import { CloseGlyph, FileThumb, ProgressTrack } from "./parts.ts"
import { labels, localeOf } from "../Locale.ts"
import { uploadQueueLabels } from "../locale/en/uploadQueue.ts"

const { t } = labels(uploadQueueLabels)

// Upload Queue: the files on their way, one row each, with the line over them saying how far the
// whole batch is ("3 of 5 uploaded · 12.4 MB of 31 MB"). The app owns the transfer: it passes each
// file's progress and Outcome in `files`, and the queue asks it to pause, resume, cancel, retry or
// remove a file. Pause shows only when the app says its transfer can go on from where it stopped.
//
// A row shows an image's thumbnail (drawn from the `File` and let go when the row leaves) or the
// file's kind, its name cut in the middle so the extension stays, and what's happening: waiting,
// how much has gone and the time left, paused, the size once done, or why it failed with Retry.

export { UploadQueueEvents, UploadQueueProps } from "./UploadQueue.core.ts"

const styles = stylex.create({
	root: { display: "grid", gap: space.md, minWidth: 0, containerType: "inline-size", inlineSize: "100%", containerName: "upload-queue" },
	head: { display: "grid", gap: space.sm, minWidth: 0 },
	headRow: { display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: space.lg, rowGap: space.xs, minWidth: 0 },
	summary: {
		flexGrow: 1,
		minWidth: 0,
		margin: 0,
		color: color.fg,
		fontSize: font.sm,
		fontWeight: weight.medium,
		fontVariantNumeric: "tabular-nums",
	},
	failedCount: { color: color.danger, fontWeight: weight.medium },
	headActions: { display: "flex", gap: space.xs, flexShrink: 0 },
	link: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		minHeight: { default: `calc(${density.control} - 4px)`, "@media (pointer: coarse)": density.control },
		paddingInline: space.sm,
		borderWidth: 0,
		borderRadius: corner.tag,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		fontFamily: "inherit",
		fontSize: font.sm,
		fontWeight: weight.medium,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		transitionProperty: "background-color, transform",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.easeOut,
		transform: { default: null, ":active": `scale(${motion.press})` },
	},
	list: {
		display: "grid",
		margin: 0,
		padding: 0,
		listStyle: "none",
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		// a long batch scrolls inside the panel instead of pushing the page
		maxBlockSize: "min(28rem, 70dvh)",
		overflowY: "auto",
		overscrollBehavior: "contain",
	},
	row: {
		display: "flex",
		alignItems: "center",
		gap: space.lg,
		minWidth: 0,
		paddingBlock: space.md,
		paddingInlineStart: space.md,
		paddingInlineEnd: space.sm,
		borderBlockStartWidth: { default: 1, ":first-child": 0 },
		borderBlockStartStyle: "solid",
		borderBlockStartColor: color.line,
		// a row that scrolled out of view costs nothing to lay out
		contentVisibility: "auto",
		containIntrinsicSize: "auto 56px",
		opacity: { default: 1, "@starting-style": 0 },
		transitionProperty: "opacity",
		transitionDuration: motion.enter,
		transitionTimingFunction: motion.easeOut,
	},
	body: { display: "grid", gap: 3, flexGrow: 1, minWidth: 0 },
	nameRow: { display: "flex", alignItems: "center", gap: space.xs, minWidth: 0 },
	name: { flexShrink: 1, fontSize: font.sm, fontWeight: weight.medium, color: color.fg },
	check: { flexShrink: 0, color: color.success },
	meta: {
		margin: 0,
		minWidth: 0,
		color: color.muted,
		fontSize: font.xs,
		lineHeight: leading.label,
		fontVariantNumeric: "tabular-nums",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	failed: { color: color.danger, whiteSpace: "normal", overflowWrap: "anywhere" },
	track: { display: "block", marginBlockStart: 3 },
	pausedFill: { backgroundColor: color.faint },
	actions: { display: "flex", alignItems: "center", gap: space.xxs, flexShrink: 0 },
	icon: {
		display: "grid",
		placeItems: "center",
		width: { default: 28, "@media (pointer: coarse)": density.control },
		height: { default: 28, "@media (pointer: coarse)": density.control },
		padding: 0,
		borderWidth: 0,
		borderRadius: corner.control,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: { default: color.muted, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.fg } },
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		transitionProperty: "background-color, color, transform",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.easeOut,
		transform: { default: null, ":active": `scale(${motion.press})` },
	},
	retry: { color: color.fg, width: "auto", minWidth: { default: null, "@media (pointer: coarse)": density.control }, paddingInline: space.sm, gap: space.xs, display: "inline-flex", alignItems: "center", fontFamily: "inherit", fontSize: font.sm, fontWeight: weight.medium },
	// on a narrow queue the name needs the room more than the word does
	retryWord: { display: { default: "inline", "@container upload-queue (max-width: 420px)": "none" } },
})

const Icon = <M>(h: Html.H<M>, d: string, size = 14) =>
	h.svg.attrs({ width: String(size), height: String(size), viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": "1.6",
		"stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }).children(h.path.attr("d", d))

const PAUSE = "M5.5 3.5v9M10.5 3.5v9"
const PLAY = "M5 3.5v9l7.5-4.5z"
const RETRY = "M13 8a5 5 0 1 1-1.5-3.55M13 2.5v3h-3"
const CHECK = "M3.5 8.5l3 3 6-7"

export const UploadQueue = /* @__PURE__ */ Html.component(UploadQueueLogic).make({
	view: (h) => {
		const { files } = h.props
		const locale = localeOf(h, h.props.locale)
		const totals = queueSummary(h, files, locale)
		const pausable = h.props.pausable === true
		const announcement = files.length === 0
			? ""
			: totals.failed > 0
				? t(h, "uploadQueue.uploadedFailed", { done: formatNumber(totals.done, locale), count: formatNumber(files.length, locale), failed: formatNumber(totals.failed, locale) })
				: t(h, "uploadQueue.uploadedOf", { done: formatNumber(totals.done, locale), count: formatNumber(files.length, locale) })
		return h.section.attrs({ "aria-label": h.props.label, ...sx(styles.root) }).children(
			h.p.key("live").attrs({ "aria-live": "polite", ...sx(visuallyHidden) }).children(announcement),
			h.props.hideSummary !== true && files.length > 0 &&
				h.div.key("head").attrs(sx(styles.head)).children(
					h.div.attrs(sx(styles.headRow)).children(
						h.p.attrs(sx(styles.summary)).children(
							totals.summary,
							totals.failed > 0 && h.span.attrs(sx(styles.failedCount)).children(t(h, "uploadQueue.formatnumberFailed", { formatNumber: formatNumber(totals.failed, locale) })),
						),
						h.div.attrs(sx(styles.headActions)).children(
							totals.failed > 1 &&
								h.button.key("retry-all").attrs({ type: "button", ...sx(styles.link) }).on("click", UploadQueueMessage.ClickedRetryFailed())
									.children(Icon(h, RETRY), t(h, "uploadQueue.retryAll")),
							totals.done > 0 &&
								h.button.key("clear").attrs({ type: "button", ...sx(styles.link) }).on("click", UploadQueueMessage.ClickedClearDone())
									.children(t(h, "uploadQueue.clearFinished")),
						),
					),
					totals.working && ProgressTrack(h, totals.fraction),
				),
			files.length > 0 &&
				h.ul.key("list").attrs({ "aria-label": h.props.label, ...sx(styles.list) }).onMount(KeepFocus({})).children(
					files.map((item) => Row(h, item, pausable, locale)),
				),
		)
	},
})

const Row = (h: Html.H<UploadQueueMessage>, item: UploadItem, pausable: boolean, locale: string | undefined) => {
	const status = uploadStatus(item)
	const fraction = uploadFraction(item)
	const percent = Math.round(fraction * 100)
	const meta = uploadMeta(h, item, locale)
	const actions = actionsFor(item, pausable)
	const button = (key: "pause" | "resume" | "remove" | "cancel", message: UploadQueueMessage, d: string) =>
		h.button.key(key).attrs({ type: "button", "aria-label": t(h, `uploadQueue.${key}Name`, { name: item.name }), title: t(h, `uploadQueue.${key}`), ...sx(styles.icon) })
			.on("click", message).children(key === "cancel" || key === "remove" ? CloseGlyph(h) : Icon(h, d))
	return h.li.key(item.id).attrs({ "data-status": status, ...sx(styles.row) }).children(
		FileThumb(h, item, 36),
		h.div.attrs(sx(styles.body)).children(
			h.div.attrs(sx(styles.nameRow)).children(
				FileName(h, item.name, styles.name),
				status === "done" && h.span.attrs({ ...sx(styles.check) }).children(Icon(h, CHECK, 14)),
				status === "done" && h.span.attrs(sx(visuallyHidden)).children(t(h, "uploadQueue.uploaded")),
			),
			h.p.attrs(sx(styles.meta, status === "failed" && styles.failed)).children(
				status === "uploading" && h.span.attrs(sx(visuallyHidden)).children(t(h, "uploadQueue.uploadingPercent", { percent })),
				meta,
			),
			(status === "uploading" || status === "paused") &&
				h.span
					.attrs({ role: "progressbar", "aria-label": `${item.name}`, "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(percent), ...sx(styles.track) })
					.children(ProgressTrack(h, fraction, status === "paused" ? { fill: styles.pausedFill } : {})),
		),
		h.div.attrs(sx(styles.actions)).children(
			actions.retry &&
				h.button.key("retry").attrs({ type: "button", "aria-label": t(h, "uploadQueue.retryName", { name: item.name }), ...sx(styles.icon, styles.retry) })
					.on("click", UploadQueueMessage.ClickedRetry({ id: item.id })).children(Icon(h, RETRY), h.span.attrs(sx(styles.retryWord)).children(t(h, "uploadQueue.retry"))),
			actions.pause && button("pause", UploadQueueMessage.ClickedPause({ id: item.id }), PAUSE),
			actions.resume && button("resume", UploadQueueMessage.ClickedResume({ id: item.id }), PLAY),
			actions.remove
				? button("remove", UploadQueueMessage.ClickedRemove({ id: item.id }), "")
				: button("cancel", UploadQueueMessage.ClickedCancel({ id: item.id }), ""),
		),
	)
}
