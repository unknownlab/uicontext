import type * as Native from "@effect/ui-native/Native"
import type { StatusHistory } from "../../StatusTimeline.core.ts"
import { StatusTimeline } from "../StatusTimeline.ts"

/** Put timestamps beside titles by default; both wrap when the inspector narrows. */
export const DesktopStatusTimeline = <M>(h: Native.H<M>, options: StatusHistory) =>
	StatusTimeline(h, { ...options, density: options.density ?? "compact" }).style({ minWidth: 0, flexShrink: 1 })
