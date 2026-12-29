import type * as Native from "@effect/ui-native/Native"
import { Progress, ProgressCircle, type ProgressCircleOptions, type ProgressOptions } from "../Progress.ts"

/** Reserve the numeric readout for determinate work. Unknown progress is not zero. */
export const DesktopProgress = <M>(h: Native.H<M>, options: ProgressOptions) =>
	Progress(h, { ...options, size: options.size ?? "sm", showValue: options.showValue ?? (options.value !== null) }).style({ minWidth: 0, flexShrink: 1 })

export const DesktopProgressCircle = <M>(h: Native.H<M>, options: ProgressCircleOptions) =>
	ProgressCircle(h, { ...options, size: options.size ?? "sm" }).style({ flexShrink: 0 })
