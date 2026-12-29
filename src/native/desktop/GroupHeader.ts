import type * as Native from "@effect/ui-native/Native"
import { GroupHeader, type GroupHeaderOptions } from "../GroupHeader.ts"
import { themeOf } from "../Theme.ts"
import { desktop } from "../tokens.ts"
import { type PointerOptions, pointerTarget } from "./Pointer.ts"

export type DesktopGroupHeaderOptions<M, R = never> = GroupHeaderOptions<M, R> & PointerOptions<M>

/** Hover identifies the toggle by testID (or title), never its changing count. Keep end actions
 * outside its focus target; the list owner decides which group stays pinned over a viewport. */
export const DesktopGroupHeader = <M, R = never>(h: Native.H<M>, options: DesktopGroupHeaderOptions<M, R>) => {
	const { space, corner } = themeOf(h)
	return GroupHeader(h, options, pointerTarget(h, options, { paddingHorizontal: space.xs, borderRadius: corner.control }))
		.style({ minHeight: desktop.control, minWidth: 0 })
}
