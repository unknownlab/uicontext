import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../src/Sx.ts"
import { color } from "../../src/tokens.stylex.ts"
import { hostLabels } from "./components.ts"
import { pill } from "./controls.ts"
import { Icon } from "./icons.ts"
import { screenshotHref, sourceHref, type SourceHost } from "./sourceExamples.ts"

const styles = stylex.create({
	frame: { display: "block", borderRadius: "0.625rem", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	image: { display: "block", width: "100%", height: "auto" },
	small: { paddingInline: "0.75rem", fontSize: "0.8125rem" },
})

export const SourceLink = <M>(h: Html.H<M>, slug: string, title: string, host: SourceHost, compact = false) =>
	h.a.key(host).attrs({
		href: sourceHref(slug, host), download: `${slug}-${host}.zip`,
		"aria-label": `Download ${title} ${hostLabels[host]} source ZIP`, ...sx(pill.root, !compact && pill.primary, compact && styles.small),
	}).children(Icon(h, "download", 15), compact ? `${hostLabels[host]} ZIP` : "Download source ZIP")

export const HostScreenshot = <M>(h: Html.H<M>, slug: string, title: string, host: SourceHost) => {
	const src = screenshotHref(slug, host)
	return h.a.attrs({ href: src, target: "_blank", rel: "noopener", ...sx(styles.frame) }).children(
		h.img.attrs({ src, alt: `Enlarge ${title} on ${hostLabels[host]} (screenshot)`, loading: "lazy", decoding: "async", width: "1200", height: "750", ...sx(styles.image) }),
	)
}
