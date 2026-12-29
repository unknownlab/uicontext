import type * as Native from "@effect/ui-native/Native"
import { type ContentsOptions, contentsRows, contentsTitle } from "../TableOfContents.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export const contentsLinks = (button: typeof Button, dense: boolean) => <M>(h: Native.H<M>, options: ContentsOptions<M>) => {
	const theme = themeOf(h)
	const title = contentsTitle(h, options.title)
	return h.view.prop("role", "list").prop("accessibilityLabel", title).style({ gap: theme.space.xs }).children(
		h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(title),
		contentsRows(options).map((row) => h.view.key(row.id).style({ paddingStart: row.depth * (dense ? theme.space.sm : theme.space.md), alignItems: "flex-start" }).children(
			button(h, { label: row.text, emphasis: row.active ? "soft" : "ghost", tone: row.active ? "accent" : "neutral", onPress: row.activate() }, { selected: row.active }))))
}
export const TableOfContents = contentsLinks(Button, false)
