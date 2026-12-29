import type * as Native from "@effect/ui-native/Native"
import { countShown, countText, countWords } from "../../CountBadge.core.ts"
import { localeRead } from "../../locale/labels.ts"
import type { CountBadgeOptions } from "../CountBadge.ts"
import { themeOf } from "../Theme.ts"

/** Static sidebar counter: avoid replaying an entrance animation as rows recycle. */
export const DesktopCountBadge = <M>(h: Native.H<M>, options: CountBadgeOptions) => {
	if (!countShown(options)) return null
	const theme = themeOf(h)
	const locale = options.locale ?? localeRead(h)?.locale
	const quiet = options.tone === "quiet"
	const backgroundColor = quiet ? theme.color.selected : options.tone === "alert" ? theme.color.badge : options.tone === "danger" ? theme.color.danger : theme.color.accent
	const color = quiet ? theme.color.fg : options.tone === "alert" ? theme.color.badgeFg : theme.color.accentFg
	return h.view.prop("accessible", true).prop("accessibilityLabel", countWords({ ...options, max: Number.MAX_SAFE_INTEGER, locale })).prop("testID", options.testID)
		.style({ backgroundColor, alignSelf: "center", borderRadius: theme.corner.control, paddingHorizontal: options.dot ? theme.space.xs : theme.space.sm,
			paddingVertical: options.dot ? theme.space.xs : theme.space.xxs }).children(
			!options.dot && h.text.style({ ...theme.type.meta, color }).children(countText(options.count ?? 0, options.max, locale)))
}
