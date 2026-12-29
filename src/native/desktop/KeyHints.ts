import type * as Native from "@effect/ui-native/Native"
import { KeyHints, type KeyHintsOptions } from "../KeyHints.ts"

export const DesktopKeyHints = <M>(h: Native.H<M>, options: Omit<KeyHintsOptions, "touch">) =>
	KeyHints(h, { ...options, touch: true })
