import type * as Native from "@effect/ui-native/Native"
import { AspectImage, type AspectImageOptions, AspectRatio, type AspectRatioOptions, aspectValue } from "../AspectRatio.ts"

/** Keep letterboxed media within the pane even when its width grows independently. */
const bounds = (ratio: string, height?: number) => height !== undefined && Number.isFinite(height) && height > 0
	? { maxWidth: height * aspectValue(ratio), alignSelf: "center" as const } : { minWidth: 0 }

export const DesktopAspectRatio = <M, R = never>(h: Native.H<M>, options: AspectRatioOptions<M, R> & { readonly paneHeight?: number }) =>
	AspectRatio(h, options).style(bounds(options.ratio, options.paneHeight))

export const DesktopAspectImage = <M>(h: Native.H<M>, options: AspectImageOptions & { readonly paneHeight?: number }) =>
	AspectImage(h, { ...options, fit: options.fit ?? "contain" }).style(bounds(options.ratio, options.paneHeight))
