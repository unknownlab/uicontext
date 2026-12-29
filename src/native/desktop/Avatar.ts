import type * as Native from "@effect/ui-native/Native"
import { Avatar, type AvatarOptions, avatarBox } from "../Avatar.ts"
import { desktop } from "../tokens.ts"

/** Choose the largest compact avatar that fits without changing the table row height. */
export const DesktopAvatar = <M>(h: Native.H<M>, options: AvatarOptions & { readonly rowHeight?: number }) => {
	const height = options.rowHeight ?? desktop.row
	const size = options.size ?? (["md", "sm", "xs"] as const).find((key) => avatarBox(key) <= height) ?? "xs"
	return Avatar(h, { ...options, size }).style({ flexShrink: 0 })
}
