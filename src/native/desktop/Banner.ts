import type * as Native from "@effect/ui-native/Native"
import { Banner, type BannerOptions } from "../Banner.ts"
import { DesktopButton } from "./Button.ts"

/** The announcement isn't a focus stop. Both actions keep their own keyboard and pointer targets. */
export const DesktopBanner = <M, R = never>(h: Native.H<M>, options: BannerOptions<M, R>) =>
	Banner(h, options, DesktopButton)
