import type * as Native from "@effect/ui-native/Native"
import { Checkbox, type CheckboxOptions } from "../Checkbox.ts"
import { themeOf } from "../Theme.ts"
import { desktop } from "../tokens.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

export const DesktopCheckbox = <M>(h: Native.H<M>, options: CheckboxOptions<M> & PointerOptions<M>) => {
	const t = themeOf(h)
	return Checkbox(h, options, pointerTarget(h, options, options.label === undefined
		? { width: desktop.control, height: desktop.control }
		: { gap: t.space.sm, paddingHorizontal: t.space.xs, borderRadius: t.corner.control }))
}
