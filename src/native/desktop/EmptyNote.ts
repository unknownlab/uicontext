import type * as Native from "@effect/ui-native/Native"
import type { EmptyNoteOptions } from "../EmptyNote.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopEmptyNote = <M, R = never>(h: Native.H<M>, options: EmptyNoteOptions<M, R>) => {
	const theme = themeOf(h)
	return h.view.style({ padding: theme.space.sm, gap: theme.space.xs, alignItems: "center", flexDirection: "row", flexWrap: "wrap",
		borderWidth: options.framed ? theme.stroke.hairline : 0, borderColor: theme.color.lineStrong, borderRadius: theme.corner.control }).children(
		options.icon, h.text.style({ ...theme.type.meta, color: theme.color.muted, flexGrow: 1, flexShrink: 1 }).children(options.text),
		options.action && DesktopButton(h, { ...options.action, emphasis: "ghost", tone: "accent" }))
}
