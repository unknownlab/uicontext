import type * as Native from "@effect/ui-native/Native"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export interface EmptyNoteOptions<M, R = never> {
	readonly text: string
	readonly framed?: boolean | undefined
	readonly icon?: Native.NoTextInput<M, R> | undefined
	readonly action?: { readonly label: string; readonly onPress: M } | undefined
}

export const EmptyNote = <M, R = never>(h: Native.H<M>, options: EmptyNoteOptions<M, R>) => {
	const theme = themeOf(h)
	return h.view.style({ padding: theme.space.md, gap: theme.space.sm, alignItems: "center", flexDirection: "row", flexWrap: "wrap",
		...(options.framed ? { borderWidth: theme.stroke.hairline, borderStyle: "dashed", borderColor: theme.color.lineStrong, borderRadius: theme.corner.card, justifyContent: "center" } as const : {}),
	}).children(
		options.icon,
		h.text.style({ ...theme.type.body, flexShrink: 1, color: theme.color.muted, textAlign: options.framed ? "center" : "auto" }).children(options.text),
		options.action && Button(h, { ...options.action, emphasis: "ghost", size: "sm", tone: "accent" }),
	)
}
