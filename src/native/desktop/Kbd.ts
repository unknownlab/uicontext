import type * as Native from "@effect/ui-native/Native"
import { Kbd, type KbdOptions } from "../Kbd.ts"

export const DesktopKbd = <M>(h: Native.H<M>, keys: string | readonly string[], options: KbdOptions = {}) =>
	Kbd(h, keys, { size: "sm", ...options })
