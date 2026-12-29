import type * as Native from "@effect/ui-native/Native"
import { Thumbs, type ThumbsOptions } from "../Thumbs.ts"
import { desktop } from "../tokens.ts"
import { type PointerOptions, pointerTarget } from "./Pointer.ts"

export const DesktopThumbs = <M>(h: Native.H<M>, options: ThumbsOptions<M> & PointerOptions<M>) =>
	Thumbs(h, options, pointerTarget(h, options, { width: desktop.control, height: desktop.control }))
