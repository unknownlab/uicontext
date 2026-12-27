import { Image } from "@effect/ui-native/kit/Image"
import type * as Native from "@effect/ui-native/Native"
import { themeOf } from "./Theme.ts"

export interface AspectRatioOptions<M, R = never> {
	readonly ratio: string
	readonly children: Native.NoTextInput<M, R>
	readonly shape?: "rounded" | "circle" | undefined
}
export interface AspectImageOptions {
	readonly ratio: string
	readonly src?: string | undefined
	readonly alt: string
	readonly fit?: "cover" | "contain" | undefined
	readonly shape?: "rounded" | "circle" | undefined
}

/** Accept a positive CSS ratio without passing CSS to Yoga. A malformed ratio reserves a square. */
export const aspectValue = (ratio: string) => {
	const match = /^\s*(\d*\.?\d+)\s*(?:\/\s*(\d*\.?\d+))?\s*$/u.exec(ratio)
	if (!match) return 1
	const value = Number(match[1]) / Number(match[2] ?? 1)
	return value > 0 && Number.isFinite(value) ? value : 1
}

export const AspectRatio = <M, R = never>(h: Native.H<M>, options: AspectRatioOptions<M, R>) => {
	const theme = themeOf(h)
	return h.view.style({ width: "100%", aspectRatio: aspectValue(options.ratio), backgroundColor: theme.color.raised, overflow: "hidden",
		borderRadius: options.shape === "circle" ? theme.corner.pill : options.shape === "rounded" ? theme.corner.card : 0,
	}).children(options.children)
}

export const AspectImage = <M>(h: Native.H<M>, options: AspectImageOptions) => {
	const theme = themeOf(h)
	const named = options.alt !== ""
	return AspectRatio(h, { ratio: options.ratio, shape: options.shape, children:
		options.src ? Image(h, { source: options.src }).style({ width: "100%", height: "100%", resizeMode: options.fit ?? "cover" })
			.prop("accessible", named).prop("accessibilityLabel", options.alt).prop("importantForAccessibility", named ? "yes" : "no")
			: h.view.style({ flex: 1, justifyContent: "center", alignItems: "center", padding: theme.space.sm })
				.prop("role", named ? "img" : undefined).prop("accessible", named).prop("accessibilityLabel", options.alt)
				.children(named && h.text.prop("numberOfLines", 2).style({ ...theme.type.meta, color: theme.color.muted }).children(options.alt)),
	})
}
