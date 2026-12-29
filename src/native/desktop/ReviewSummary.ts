import type * as Native from "@effect/ui-native/Native"
import { reviewActions, type ReviewOptions } from "../../ReviewSummary.core.ts"
import { ReviewItem } from "../ReviewSummary.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopReviewSummary = <M>(h: Native.H<M>, options: ReviewOptions<M>) => {
	const theme = themeOf(h)
	const { summary, buckets, reviews, max, more } = reviewActions(options)
	return h.view.style({ gap: theme.space.sm }).children(
		h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(summary(h)),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(buckets.map((bucket) =>
			DesktopButton(h, { label: bucket.label(h), disabled: bucket.disabled, onPress: bucket.activate(), emphasis: bucket.selected ? "solid" : "soft" },
				{ selected: bucket.selected }).key(String(bucket.stars)))),
		reviews.map((review) => ReviewItem(h, { review, max, locale: options.locale })),
		more && DesktopButton(h, { label: more.label(h), busyLabel: more.label(h), disabled: more.disabled, busy: more.disabled, onPress: more.onPress }),
	)
}
