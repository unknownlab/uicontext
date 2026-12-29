import type { OpenTui } from "@effect/ui-opentui"
import { bannerLabels } from "../locale/en/banner.ts"
import { labels } from "../locale/labels.ts"
import { type Cursor, type Orientation } from "./Actions.ts"
import { ButtonGroup, buttonItems } from "./ButtonGroup.ts"
import { tone } from "./tone.ts"

const { t } = labels(bannerLabels)

/** The owner removes the banner and chooses the next block after dismissal. */
export const bannerItems = <M>(options: {
	readonly title: string
	readonly body?: string
	readonly tone?: "neutral" | "info" | "warning" | "danger"
	readonly orientation?: Orientation
	readonly action?: { readonly label: string; readonly onPress: M; readonly busy?: boolean }
	readonly onDismiss?: M
}) => ({
	...options,
	items: buttonItems<M>({ orientation: options.orientation ?? "horizontal", buttons: [
		...(options.action ? [{ id: "action", ...options.action }] : []),
		...(options.onDismiss === undefined ? [] : [{ id: "dismiss", label: bannerLabels["banner.dismiss"], onPress: options.onDismiss }]),
	] }),
})

export const Banner = <M>(h: OpenTui.H<M>, at: Cursor<M>, banner: ReturnType<typeof bannerItems<M>>) => {
	const urgent = banner.tone === "danger" || banner.tone === "warning"
	const fg = banner.tone === "danger" ? tone.danger : banner.tone === "warning" ? tone.warning : banner.tone === "info" ? tone.accent : tone.fg
	return h.box.style({ flexDirection: "column" }).children(
		h.text.style({ fg }).children(`${urgent ? "! " : ""}${banner.title}`),
		banner.body !== undefined && h.text.style({ fg: tone.fg }).children(banner.body),
		banner.items.length > 0 && ButtonGroup(h, at, banner.items.map((item) => item.id === "dismiss" ? { ...item, label: t(h, "banner.dismiss") } : item)),
	)
}
