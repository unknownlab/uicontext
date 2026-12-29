import type * as Native from "@effect/ui-native/Native"
import { qrMatrix, qrPath, type QrLevel } from "../QrCode.core.ts"
import { labels } from "../locale/labels.ts"
import { qrCodeLabels } from "../locale/en/qrCode.ts"
import { Drawing, Shape } from "./Icon.ts"
import { themeOf } from "./Theme.ts"

export { qrMatrix, qrPath, type QrLevel, type QrMatrix } from "../QrCode.core.ts"
const { t } = labels(qrCodeLabels)
export interface QrCodeOptions {
	readonly value: string
	readonly label?: string | undefined
	readonly level?: QrLevel | undefined
	readonly size?: number | undefined
	readonly margin?: number | undefined
	readonly caption?: boolean | undefined
}
export const QrCode = <M>(h: Native.H<M>, options: QrCodeOptions) => {
	const theme = themeOf(h)
	const matrix = qrMatrix(options.value, options.level)
	if (!matrix) return h.text.prop("role", "alert").style({ ...theme.type.body, color: theme.color.danger }).children(t(h, "qrCode.thisIsTooLong"))
	const margin = Math.max(0, Math.floor(options.margin ?? 4))
	const grid = matrix.size + 2 * margin
	const size = Math.max(grid, options.size ?? 176)
	// The quiet zone is part of the code, not the surrounding theme.
	return h.view.style({ gap: theme.space.sm, alignItems: "center" }).children(
		h.view.prop("accessible", true).prop("role", "img").prop("accessibilityLabel", options.label ?? `QR: ${options.value}`)
			// content color: scanners need a white quiet zone in both themes.
			.style({ backgroundColor: "#ffffff", width: size, height: size }).children(
				// content color: QR modules are black against that white quiet zone.
				Drawing(h, { width: size, height: size, grid }, [Shape(h, { d: qrPath(matrix, margin), fill: "#000000" })])),
		options.caption && h.text.prop("selectable", true).style({ ...theme.type.meta, color: theme.color.fg }).children(options.value))
}
