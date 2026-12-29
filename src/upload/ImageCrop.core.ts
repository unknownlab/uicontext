import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { clampArea, coverArea, CropArea, panArea, type Size, zoomArea } from "./crop.ts"

export const ImageCropEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the area to keep, in the image's pixels */
	RequestedCrop: { area: CropArea },
})

export const ImageCropProps = /* @__PURE__ */ Schema.Struct({
	/** the picture: a URL, or an object URL for a file the person just chose */
	src: Schema.String,
	/** what's being cropped, as the control's name: "Profile photo" */
	label: Schema.String,
	/** the area kept, in the image's pixels; null to start centered */
	value: Schema.NullOr(CropArea),
	/** the frame's width ÷ height; 1 by default */
	aspect: Schema.optional(Schema.Number),
	/** a circle mask for a profile photo (its aspect is 1) */
	shape: Schema.optional(Schema.Literals(["rect", "circle"])),
	/** how far in it can go, from the whole picture; 4 by default */
	maxZoom: Schema.optional(Schema.Number),
	/** shows the crop and takes no changes */
	disabled: Schema.optional(Schema.Boolean),
})
export type ImageCropProps = typeof ImageCropProps.Type
export const aspectOf = (props: ImageCropProps) => (props.shape === "circle" ? 1 : Math.max(0.05, props.aspect ?? 1))
export const maxZoomOf = (props: ImageCropProps) => Math.max(1, props.maxZoom ?? 4)
export const currentArea = (image: Size, props: ImageCropProps) =>
	props.value === null ? coverArea(image, aspectOf(props)) : clampArea(image, aspectOf(props), props.value, maxZoomOf(props))

const NUDGE = 0.02
const STEP = 1.1

export const cropKey = (image: Size, props: ImageCropProps, key: string, shift = false) => {
	if (props.disabled || image.width <= 0 || image.height <= 0) return null
	const aspect = aspectOf(props)
	const max = maxZoomOf(props)
	const area = currentArea(image, props)
	const by = shift ? NUDGE * 5 : NUDGE
	return (
		// physical arrows: they pan the crop over the image, whose pixels never mirror
		key === "ArrowLeft" ? panArea(image, aspect, area, -by, 0, max)
		: key === "ArrowRight" ? panArea(image, aspect, area, by, 0, max)
		: key === "ArrowUp" ? panArea(image, aspect, area, 0, -by, max)
		: key === "ArrowDown" ? panArea(image, aspect, area, 0, by, max)
		: key === "+" || key === "=" ? zoomArea(image, aspect, area, shift ? STEP * STEP : STEP, 0.5, 0.5, max)
		: key === "-" || key === "_" ? zoomArea(image, aspect, area, 1 / (shift ? STEP * STEP : STEP), 0.5, 0.5, max)
		: key === "0" ? coverArea(image, aspect)
		: null
	)
}
