import type * as Native from "@effect/ui-native/Native"
import { NumberInput, type NumberInputOptions } from "../NumberInput.ts"

/** Arrow keys step, Page Up and Page Down take the larger step. */
export const DesktopNumberInput = <M>(h: Native.H<M>, options: NumberInputOptions<M>) => NumberInput(h, options, true)
