import type * as Native from "@effect/ui-native/Native"
import { RadioGroup, type RadioGroupOptions } from "../RadioGroup.ts"
import { themeOf } from "../Theme.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

export const DesktopRadioGroup = <M>(h: Native.H<M>, options: RadioGroupOptions<M> & PointerOptions<M>) => {
	const t = themeOf(h)
	return RadioGroup(h, options, pointerTarget(h, options, { gap: t.space.sm, paddingHorizontal: t.space.xs, borderRadius: t.corner.control }))
}
