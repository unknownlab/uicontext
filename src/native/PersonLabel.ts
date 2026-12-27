import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { Avatar, type AvatarOptions, avatarLabel } from "./Avatar.ts"
import { themeOf, pressFeedback } from "./Theme.ts"

export interface PersonLabelOptions<M> {
	readonly person: Pick<AvatarOptions, "id" | "name" | "image" | "presence" | "agent">
	readonly meta?: string | undefined
	readonly size?: "sm" | "md" | "lg" | undefined
	readonly key?: string | undefined
	readonly onPress?: M | undefined
}

/** One spoken name, including presence, even when both avatar and text are visible. */
export const PersonLabel = <M>(h: Native.H<M>, options: PersonLabelOptions<M>) => {
	const theme = themeOf(h)
	const { person, size = "md", onPress } = options
	const base = onPress === undefined ? h.view : Pressable(h, { onPress, props: pressFeedback({ opacity: theme.state.pressed }) }).prop("role", "link")
	const name = [avatarLabel(person), options.meta].filter(Boolean).join(", ")
	const row = base.prop("accessible", true).prop("accessibilityLabel", name)
		.style({ flexDirection: "row", alignItems: "center", gap: theme.space.sm, minHeight: onPress === undefined ? undefined : theme.density.control }).children(
			Avatar(h, { ...person, size, decorative: true }),
			h.view.style({ flexShrink: 1, minWidth: 0 }).children(
				h.text.prop("numberOfLines", 1).style({ ...theme.type.control, color: theme.color.fg, fontSize: size === "sm" ? theme.font.sm : theme.font.base }).children(person.name),
				options.meta !== undefined && h.text.prop("numberOfLines", 1).style({ ...theme.type.meta, color: theme.color.muted }).children(options.meta),
			),
		)
	return options.key === undefined ? row : row.key(options.key)
}
