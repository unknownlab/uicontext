import type * as Native from "@effect/ui-native/Native"
import { Image } from "@effect/ui-native/kit/Image"
import { aspectOf, cropKey, currentArea, type ImageCropProps } from "../upload/ImageCrop.core.ts"
import { type CropArea, placement, type Size, zoomOf } from "../upload/crop.ts"
import { labels } from "../locale/labels.ts"
import { imageCropLabels } from "../locale/en/imageCrop.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(imageCropLabels)
export interface CropOptions<M> extends ImageCropProps {
	readonly natural: Size
	readonly frameWidth: number
	readonly onCrop: (area: CropArea) => M
}
export const cropEditor = (button: typeof Button) => <M>(h: Native.H<M>, props: CropOptions<M>) => {
	const theme = themeOf(h)
	const image = props.natural
	if (!props.src || !(image.width > 0 && image.height > 0)) return h.text.prop("role", "alert").style({ color: theme.color.danger }).children(t(h, "imageCrop.thisImageCanT"))
	const area = currentArea(image, props)
	const width = Math.max(1, props.frameWidth)
	const aspect = aspectOf(props)
	const height = width / aspect
	const place = placement(image, area)
	const control = (key: string, label: string) => {
		const next = cropKey(image, props, key)
		return button(h, { label, size: "sm", emphasis: "outline", disabled: !next || (next.x === area.x && next.y === area.y && next.width === area.width), onPress: props.onCrop(next ?? area) })
	}
	const zoom = Math.round(100 * zoomOf(image, aspect, area))
	return h.view.prop("role", "group").prop("accessibilityLabel", props.label).style({ gap: theme.space.sm }).children(
		h.text.style({ ...theme.type.control, color: theme.color.fg }).children(`${props.label} · ${zoom}%`),
		h.view.style({ width, height, overflow: "hidden", borderRadius: props.shape === "circle" ? width / 2 : 0 }).children(
			Image(h, { source: props.src }).style({ position: "absolute", width: width * place.width / 100, height: height * place.height / 100,
				left: width * place.left / 100, top: height * place.top / 100, resizeMode: "cover" })),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
			// physical arrows: the image moves in screen coordinates, not in reading order.
			control("ArrowLeft", "←"), control("ArrowUp", "↑"), control("ArrowDown", "↓"), control("ArrowRight", "→"),
			control("-", t(h, "imageCrop.zoomOut")), control("+", t(h, "imageCrop.zoomIn")), control("0", "Reset")))
}
export const ImageCrop = cropEditor(Button)
