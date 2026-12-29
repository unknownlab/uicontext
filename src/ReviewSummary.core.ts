import { averageOf, type Review, reviewCounts } from "./domain/Review.ts"
import { formatNumber } from "./domain/Format.ts"
import { countLabel, type LabelOwner, labels, localeRead } from "./locale/labels.ts"
import { reviewSummaryLabels } from "./locale/en/reviewSummary.ts"

const { t } = labels(reviewSummaryLabels)
export interface ReviewOptions<M> {
	readonly reviews: readonly Review[]
	readonly counts?: readonly number[] | undefined
	readonly stars: number | null
	readonly onStarsChange: (stars: number | null) => M
	readonly shown?: number | undefined
	readonly onMore?: M | undefined
	readonly loadingMore?: boolean | undefined
	readonly max?: number | undefined
	readonly locale?: string | undefined
}

/** Counts can describe a larger collection than the currently loaded page. */
export const reviewPage = <M>(options: ReviewOptions<M>) => {
	const max = options.max ?? 5
	const counts = options.counts ?? reviewCounts(options.reviews, max)
	const total = counts.reduce((a, b) => a + b, 0)
	const average = averageOf(counts)
	const filtered = options.stars === null ? options.reviews : options.reviews.filter((r) => Math.round(r.rating) === options.stars)
	const shown = Math.min(filtered.length, Math.max(0, options.shown ?? filtered.length))
	const matching = options.stars === null ? total : (counts[options.stars - 1] ?? 0)
	const left = Math.max(0, matching - shown)
	return { counts, total, average, filtered, shown, matching, left, max }
}

export const reviewActions = <M>(options: ReviewOptions<M>) => {
	const { counts, total, average, filtered, shown, left, max } = reviewPage(options)
	const locale = (h: LabelOwner) => options.locale ?? localeRead(h)?.locale
	const buckets = Array.from({ length: max }, (_, i) => {
		const stars = max - i
		const count = counts[stars - 1] ?? 0
		const selected = stars === options.stars
		return { stars, count, selected, disabled: !selected && !count, activate: () => options.onStarsChange(selected ? null : stars),
			label: (h: LabelOwner) => t(h, "reviewSummary.bar", { stars: countLabel(h, stars, "star", locale(h)), count: countLabel(h, count, "review", locale(h)) }) }
	})
	const summary = (h: LabelOwner) => average === null ? t(h, "reviewSummary.noReviews")
		: `${t(h, "reviewSummary.outOf", { score: formatNumber(average, locale(h), { minimumFractionDigits: 1, maximumFractionDigits: 1 }), max })} · ${countLabel(h, total, "review", locale(h))}`
	const more = left > 0 && options.onMore !== undefined ? { onPress: options.onMore, disabled: !!options.loadingMore,
		label: (h: LabelOwner) => options.loadingMore ? t(h, "reviewSummary.loading") : t(h, "reviewSummary.showMore", { n: formatNumber(left, locale(h)) }) } : undefined
	return { summary, buckets, more, reviews: filtered.slice(0, shown), max }
}
