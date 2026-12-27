import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { labels, localeRead } from "../locale/labels.ts"
import { reviewSummaryLabels } from "../locale/en/reviewSummary.ts"
import { a11yState } from "./AccessibilityState.ts"
import { iconPaths, PathIcon } from "./Icon.ts"
import { type ControlTarget, themeOf, pressFeedback } from "./Theme.ts"

const { t } = labels(reviewSummaryLabels)
export interface RatingOptions<M> {
	readonly label: string
	readonly showLabel?: boolean | undefined
	readonly value: number | null
	readonly onChange: (value: number | null) => M
	readonly max?: number | undefined
	readonly words?: ReadonlyArray<string> | undefined
	readonly clearable?: boolean | undefined
	readonly disabled?: boolean | undefined
}
export interface RatingDisplayOptions {
	readonly value: number
	readonly max?: number | undefined
	readonly count?: number | undefined
	readonly locale?: string | undefined
	readonly size?: "sm" | "lg" | undefined
	readonly hideScore?: boolean | undefined
}

const starCount = (max?: number) => max !== undefined && Number.isSafeInteger(max) && max > 0 ? max : 5
export const Rating = <M>(h: Native.H<M>, options: RatingOptions<M>, target?: ControlTarget<M>, preview = options.value) => {
	const theme = themeOf(h)
	const max = starCount(options.max)
	const word = preview === null ? undefined : options.words?.[preview - 1]
	return h.view.style({ gap: theme.space.xs, opacity: options.disabled ? theme.state.disabled : 1 }).children(
		options.showLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(options.label),
		h.view.prop("role", "radiogroup").prop("accessibilityLabel", options.label).style({ flexDirection: "row", flexWrap: "wrap" }).children(
			Array.from({ length: max }, (_, i) => {
				const n = i + 1
				const checked = options.value === n
				const label = t(h, "reviewSummary.starsOf", { stars: n, max })
				const canPick = !options.disabled && (!checked || options.clearable)
				const button = (canPick ? Pressable(h, { onPress: options.onChange(checked ? null : n), props: pressFeedback({ opacity: theme.state.pressed }) }) : h.view)
					.key(String(n)).prop("role", "radio").prop("accessibilityLabel", options.words?.[i] ? `${label}, ${options.words[i]}` : label)
					.prop("accessibilityState", a11yState({ checked, disabled: !!options.disabled }))
					.style({ minWidth: theme.density.control, minHeight: theme.density.control, alignItems: "center", justifyContent: "center" })
					.children(PathIcon(h, iconPaths.star, n <= (preview ?? 0) ? { size: 24, fill: theme.color.caution } : { size: 24, color: theme.color.muted }))
				return target ? target(button, String(n), !!options.disabled) : button
			}),
		),
		options.words !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(word ?? ""),
	)
}

/** Keep partial stars, rather than rounding a 4.5 average up to a perfect score. */
export const RatingDisplay = <M>(h: Native.H<M>, options: RatingDisplayOptions) => {
	const theme = themeOf(h)
	const max = starCount(options.max)
	const value = Number.isFinite(options.value) ? Math.min(max, Math.max(0, options.value)) : 0
	const locale = options.locale ?? localeRead(h)?.locale
	const score = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)
	const count = options.count === undefined ? "" : ` (${new Intl.NumberFormat(locale).format(options.count)})`
	const size = options.size === "lg" ? 22 : 16
	return h.view.prop("accessible", true).prop("role", "img").prop("accessibilityLabel", t(h, "reviewSummary.outOf", { score, max }) + count)
		.style({ flexDirection: "row", alignItems: "center", gap: theme.space.sm }).children(
			h.view.style({ flexDirection: "row" }).prop("importantForAccessibility", "no-hide-descendants").children(Array.from({ length: max }, (_, i) => {
				const fill = Math.min(1, Math.max(0, value - i))
				return h.view.key(String(i)).style({ width: size, height: size }).children(
					PathIcon(h, iconPaths.star, { size, fill: theme.color.lineStrong }),
					fill > 0 && h.view.style({ position: "absolute", start: 0, top: 0, overflow: "hidden", width: size * fill }).children(PathIcon(h, iconPaths.star, { size, fill: theme.color.caution })),
				)
			})),
			(!options.hideScore || count !== "") && h.text.style({ ...theme.type.meta, color: theme.color.fg }).children(options.hideScore ? count.trim() : score + count),
		)
}
