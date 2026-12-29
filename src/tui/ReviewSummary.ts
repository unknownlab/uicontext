import type { OpenTui } from "@effect/ui-opentui"
import { reviewActions, type ReviewOptions } from "../ReviewSummary.core.ts"
import { reviewDate } from "../domain/Review.ts"
import { actionRow, actionStrip, type Action, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** Review bodies are read in the caller's detail pane, not truncated to a single row. */
export const reviewItems = <M>(options: ReviewOptions<M> & { readonly onRead: (id: string) => M }) => {
	const { summary, buckets, reviews, more } = reviewActions(options)
	const items: Action<M>[] = buckets.map((bucket, y) => ({ id: `stars:${bucket.stars}`, x: 0, y, label: "", disabled: bucket.disabled, activate: bucket.activate }))
	for (const review of reviews) items.push({ id: `review:${review.id}`, x: 0, y: items.length,
		label: `${review.rating}★ ${review.author} · ${reviewDate(review.date, options.locale)} · ${review.title || review.body}`,
		activate: () => options.onRead(review.id) })
	if (more) items.push({ id: "more", label: "", x: 0, y: items.length, disabled: more.disabled, onPress: more.onPress })
	return { items, buckets, summary, more }
}

export const ReviewSummary = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof reviewItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.fg }).children(list.summary(h)),
		actionStrip(h, at, list.items, (item) => {
			const bucket = list.buckets[item.y]
			return actionRow(h, at, item, bucket ? `${bucket.selected ? "✓ " : ""}${bucket.label(h)}` : item.id === "more" ? list.more?.label(h) ?? "" : item.label)
		}, visible),
	)
