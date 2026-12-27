import type * as Native from "@effect/ui-native/Native"
import { SwatchPicker, type SwatchPickerOptions } from "../SwatchPicker.ts"
import { themeOf } from "../Theme.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

export const DesktopSwatchPicker = <M>(h: Native.H<M>, options: SwatchPickerOptions<M> & PointerOptions<M>) => {
	const t = themeOf(h)
	const preview = options.hovered === "none" ? options.none : options.swatches.find((s) => `color:${s.value}` === options.hovered)?.name
	return h.view.style({ gap: t.space.xs }).children(
		SwatchPicker(h, { ...options, size: options.size ?? "sm" }, pointerTarget(h, options, { borderRadius: t.corner.control })),
		options.onHover && h.text.style({ ...t.type.meta, color: t.color.muted }).children(options.disabled ? "" : preview ?? ""),
	)
}
