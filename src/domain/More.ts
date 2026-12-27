import { formatCount, formatNumber } from "./Format.ts"
import { type LabelOwner, labels, localeRead } from "../locale/labels.ts"
import { showMoreLabels } from "../locale/en/showMore.ts"

const { t } = labels(showMoreLabels)
export interface MoreOptions<M> {
	readonly shown: number
	readonly total?: number | undefined
	readonly noun: string
	readonly nouns?: string | undefined
	readonly onMore: M
	readonly step?: number | undefined
	readonly loading?: boolean | undefined
	readonly locale?: string | undefined
}

/** A known last page closes the list; an unknown total always leaves a way forward. */
export const moreState = <M>(h: LabelOwner, options: MoreOptions<M>) => {
	const { shown, total, noun, nouns } = options
	const locale = options.locale ?? localeRead(h)?.locale
	const all = total !== undefined && shown >= total
	const count = total === undefined ? `Showing ${formatCount(shown, noun, nouns, locale)}`
		: all ? `All ${formatCount(total, noun, nouns, locale)} shown`
		: `Showing ${formatNumber(shown, locale)} of ${formatCount(total, noun, nouns, locale)}`
	const step = options.step === undefined || total === undefined ? options.step : Math.max(0, Math.min(options.step, total - shown))
	const loading = !all && options.loading === true
	const label = step === undefined ? t(h, "showMore.showMore") : t(h, "showMore.showFormatnumberMore", { formatNumber: formatNumber(step, locale) })
	return { all, loading, label, busyLabel: t(h, "showMore.loading"), status: loading ? t(h, "showMore.countLoadingMore", { count }) : count }
}
