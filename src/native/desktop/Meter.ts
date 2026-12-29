import type * as Native from "@effect/ui-native/Native"
import { Meter, type MeterOptions, MeterBreakdown, type MeterBreakdownOptions } from "../Meter.ts"

export const DesktopMeter = <M>(h: Native.H<M>, options: MeterOptions) =>
	Meter(h, { ...options, thin: options.thin ?? true }).style({ minWidth: 0, flexShrink: 1 })

export const DesktopMeterBreakdown = <M>(h: Native.H<M>, options: MeterBreakdownOptions) =>
	MeterBreakdown(h, options).style({ minWidth: 0, flexShrink: 1 })
