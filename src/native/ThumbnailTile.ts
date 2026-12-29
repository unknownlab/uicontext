import type * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { Link } from "@effect/ui-native/kit/Link"
import { extension, splitName } from "../ThumbnailTile.core.ts"
import { a11yState } from "./AccessibilityState.ts"
import { AspectImage, AspectRatio } from "./AspectRatio.ts"
import { themeOf, pressFeedback } from "./Theme.ts"

export interface ThumbnailTileOptions<M> {
	readonly name: string
	readonly meta?: string | undefined
	readonly image?: { readonly src: string; readonly alt?: string } | undefined
	readonly type?: string | undefined
	readonly ratio?: string | undefined
	readonly fit?: "cover" | "contain" | undefined
	readonly href?: string | undefined
	readonly onPress?: M | undefined
	readonly selected?: boolean | undefined
	readonly action?: Native.NoTextInput<M>
}
export const thumbnail = (image: typeof AspectImage) => <M>(h: Native.H<M>, options: ThumbnailTileOptions<M>) => {
	const theme = themeOf(h)
	const ratio = options.ratio ?? "4 / 3"
	const [head, tail] = splitName(options.name)
	const label = [options.name, options.meta].filter(Boolean).join(" · ")
	const content = h.view.style({ gap: theme.space.xs, padding: theme.space.xs, borderWidth: 1, borderRadius: theme.corner.control,
		borderColor: options.selected ? theme.color.accent : theme.color.lineStrong, backgroundColor: options.selected ? theme.color.selected : theme.color.panel }).children(
		options.image ? image(h, { ratio, src: options.image.src, alt: options.image.alt ?? options.name, fit: options.fit }) :
			AspectRatio(h, { ratio, children: h.view.style({ flex: 1, justifyContent: "center", alignItems: "center" }).children(
				h.text.style({ ...theme.type.section, color: theme.color.muted }).children(options.type ?? extension(options.name))) }),
		h.view.style({ flexDirection: "row", alignItems: "center" }).children(
			h.text.prop("numberOfLines", 1).style({ ...theme.type.control, color: theme.color.fg, flexShrink: 1 }).children(head),
			!!tail && h.text.prop("numberOfLines", 1).style({ ...theme.type.control, color: theme.color.fg }).children(tail)),
		!!options.meta && h.text.prop("numberOfLines", 1).style({ ...theme.type.meta, color: theme.color.muted }).children(options.meta))
	const props = pressFeedback({ opacity: theme.state.disabled })
	const tile = options.href !== undefined ? Link(h, { href: options.href, props }).prop("role", "link").prop("accessibilityLabel", label).children(content)
		: options.onPress === undefined ? content : Pressable(h, { onPress: options.onPress, props }).prop("role", "button").prop("accessibilityLabel", label)
			.prop("accessibilityState", a11yState({ selected: !!options.selected })).children(content)
	return h.view.style({ minWidth: 0 }).children(tile, options.action !== undefined && h.view.style({ position: "absolute", top: theme.space.sm, end: theme.space.sm }).children(options.action))
}
export const ThumbnailTile = thumbnail(AspectImage)
