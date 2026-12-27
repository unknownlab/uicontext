import type * as Native from "@effect/ui-native/Native"
import { CheckboxGroup, type CheckboxGroupOptions } from "../CheckboxGroup.ts"
import { themeOf } from "../Theme.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

export const DesktopCheckboxGroup = <M>(h: Native.H<M>, options: CheckboxGroupOptions<M> & PointerOptions<M>) => {
	const t = themeOf(h)
	return CheckboxGroup(h, options, pointerTarget(h, options, { gap: t.space.sm, paddingHorizontal: t.space.xs, borderRadius: t.corner.control }))
}
