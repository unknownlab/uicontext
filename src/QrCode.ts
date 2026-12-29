import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"
import { color, corner, font, space, family } from "./tokens.stylex.ts"
import { labels, localeSource } from "./Locale.ts"
import { qrCodeLabels } from "./locale/en/qrCode.ts"

const { t } = labels(qrCodeLabels)

// QrCode: text as a QR code a phone camera reads: a link to open on a phone, an authenticator's
// setup key, a ticket at the door, a device to pair. Drawn as one SVG path, so it's sharp at any size,
// prints, and the server's HTML has it whole. Dark on white whatever the theme, since some readers
// can't read a light code on dark. The level of error correction (`M` by default) is how much of the
// code can be scuffed or covered and still read; the code grows to fit the text and, where there's
// room in that size, takes the next level up. Text too long for any size says so instead.
//
//   QrCode(h, { value: "https://birchwood.example/i/7Hq2", label: "Invite link" })
//
// `qrMatrix` gives the modules alone, for a canvas or a print of your own.

import { qrMatrix, qrPath, type QrLevel } from "./QrCode.core.ts"
export { qrMatrix, qrPath, type QrLevel, type QrMatrix } from "./QrCode.core.ts"

export interface QrCodeOptions {
	/** The text to encode: a link, an `otpauth://` URI, a ticket number. */
	readonly value: string
	/** What it's for, said to screen readers: "Invite link". The value follows it. */
	readonly label?: string | undefined
	/** How much of it can be lost and still read: L 7%, M 15% (the default), Q 25%, H 30%. */
	readonly level?: QrLevel | undefined
	/** Its width and height in pixels, quiet zone included; 176 by default. */
	readonly size?: number | undefined
	/** Blank modules round the code; 4 by default, the least readers want. */
	readonly margin?: number | undefined
	/** Shows the value under the code, for whoever can't scan it. */
	readonly caption?: boolean | undefined
	readonly style?: Style | undefined
}

const styles = stylex.create({
	root: { margin: 0, display: "inline-grid", justifyItems: "center", gap: space.sm, maxInlineSize: "100%" },
	// content color: a QR code scans as black on white in any theme
	frame: { display: "block", maxInlineSize: "100%", blockSize: "auto", borderRadius: corner.control, backgroundColor: "#ffffff" },
	caption: { maxInlineSize: "100%", fontSize: font.sm, fontFamily: family.mono, color: color.muted, overflowWrap: "anywhere", textAlign: "center", userSelect: "all" },
	tooLong: { margin: 0, padding: space.md, fontSize: font.sm, color: color.danger, borderRadius: corner.control, backgroundColor: color.hover },
})

const dims = stylex.create({ size: (px: number) => ({ inlineSize: px }) })

/** Text as a QR code, sharp at any size, with the text under it when asked. */
export const QrCode = <M>(h: Html.H<M>, options: QrCodeOptions): View.Content<M> => {
	const matrix = qrMatrix(options.value, options.level ?? "M")
	if (matrix === null) return h.p.attrs({ role: "alert", ...sx(styles.tooLong) }).children(t(h, "qrCode.thisIsTooLong"))
	const margin = options.margin ?? 4
	const side = matrix.size + margin * 2
	const name = options.label === undefined ? `QR code: ${options.value}` : `${options.label}, as a QR code: ${options.value}`
	return h.figure.attrs({ "data-qr": `${matrix.version}${matrix.level}`, ...sx(styles.root, options.style) }).children(
		h.svg.attrs({
			viewBox: `0 0 ${side} ${side}`,
			role: "img",
			"aria-label": name,
			"shape-rendering": "crispEdges",
			...sx(styles.frame, dims.size(options.size ?? 176)),
		// content color: a QR code scans as black on white in any theme
		}).children(h.path.attrs({ d: qrPath(matrix, margin), fill: "#000000" })),
		options.caption === true && h.figcaption.attrs(sx(styles.caption)).children(options.value),
	)
}
