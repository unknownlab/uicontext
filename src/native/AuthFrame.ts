import type * as Native from "@effect/ui-native/Native"
import type { Brand } from "../blocks/Brand.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

/** The enclosing screen owns scrolling, keyboard avoidance and safe areas. Limit the form's
 * width on a tablet, not the size of its text or the height of its controls. */
export const AuthFrame = <M, R = never>(h: Native.H<M>, brand: Brand, title: string, detail: string, ...content: Native.NoTextInput<M, R>[]) => {
	const t = themeOf(h)
	return h.view.style({ width: "100%", maxWidth: 480, alignSelf: "center", gap: t.space.lg }).children(
		h.view.style({ gap: t.space.xs }).children(
			h.text.style({ ...t.type.control, color: t.color.muted }).children(brand.name),
			h.text.style({ ...t.type.pageTitle, color: t.color.fg }).prop("role", "heading").children(title),
			h.text.style({ ...t.type.body, color: t.color.muted }).children(detail),
		),
		...content,
	)
}

/** Pass in the navigation slot. The parent decides how to handle routes, even a relative URL;
 * the block never opens a browser or depends on a navigator. */
export const AuthNavigation = <M>(h: Native.H<M>, links: ReadonlyArray<{ label: string; href: string | undefined }>, onOpen: (href: string) => M) =>
	h.view.style({ gap: themeOf(h).space.xs }).children(links.map(({ label, href }) => href !== undefined &&
		h.view.key(label).children(Button(h, { label, emphasis: "ghost", onPress: onOpen(href) }))))
