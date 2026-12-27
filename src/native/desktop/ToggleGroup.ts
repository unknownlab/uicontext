import type * as Native from "@effect/ui-native/Native"
import { ToggleGroup, type ToggleGroupOptions } from "../ToggleGroup.ts"
import { desktop } from "../tokens.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

export const DesktopToggleGroup = <M>(h: Native.H<M>, options: ToggleGroupOptions<M> & PointerOptions<M>) =>
	ToggleGroup(h, options, pointerTarget(h, options, { height: desktop.control }))
