import type * as Native from "@effect/ui-native/Native"
import { labels } from "../locale/labels.ts"
import { bannerLabels } from "../locale/en/banner.ts"
import { Button } from "./Button.ts"
import { mix, themeOf } from "./Theme.ts"

const { t } = labels(bannerLabels)
export interface BannerOptions<M, R = never> {
	readonly tone?: "neutral" | "info" | "warning" | "danger" | undefined
	readonly title: string
	readonly label?: string | undefined
	readonly body?: string | Native.NoTextInput<M, R> | undefined
	readonly inset?: boolean | undefined
	readonly action?: { readonly label: string; readonly onPress: M } | undefined
	readonly onDismiss?: M | undefined
}

/** Keep the announcement and the two actions separate. A danger notice interrupts, updates wait. */
export const Banner = <M, R = never>(h: Native.H<M>, options: BannerOptions<M, R>, render: typeof Button = Button) => {
	const theme = themeOf(h)
	const tone = options.tone ?? "neutral"
	const ink = tone === "neutral" ? theme.color.muted : theme.color[tone]
	const danger = tone === "danger"
	return h.view.style({ padding: theme.space.lg, gap: theme.space.sm, backgroundColor: mix(ink, theme.color.panel, 0.1),
		borderStartWidth: theme.stroke.control, borderColor: ink, borderRadius: options.inset ? theme.corner.card : 0,
	}).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).prop("role", danger ? "alert" : "status")
			.prop("accessibilityLiveRegion", danger ? "assertive" : "polite")
			.prop("accessibilityLabel", `${options.label ?? t(h, "banner.announcement")}: ${options.title}`).children(options.title),
		typeof options.body === "string" ? h.text.style({ ...theme.type.body, color: theme.color.fg }).children(options.body) : options.body,
		(options.action !== undefined || options.onDismiss !== undefined) && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm }).children(
			options.action && render(h, { ...options.action, size: "sm" }),
			options.onDismiss !== undefined && render(h, { label: t(h, "banner.dismiss"), size: "sm", emphasis: "ghost", onPress: options.onDismiss }),
		),
	)
}
