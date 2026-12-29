import type * as Native from "@effect/ui-native/Native"
import { descriptionListLabels } from "../../locale/en/descriptionList.ts"
import { labels } from "../../locale/labels.ts"
import type { DescriptionListOptions } from "../DescriptionList.ts"
import { Icon } from "../Icon.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopCopyButton } from "./CopyButton.ts"
import { recordColumns } from "./RecordColumns.ts"

export { clipboardLayer } from "./CopyButton.ts"
export type { DescriptionItem } from "../DescriptionList.ts"
const { t } = labels(descriptionListLabels)

export interface DesktopDescriptionListOptions<M, R = never> extends DescriptionListOptions<M, R> {
	/** The width of this list, including its own border and padding. */
	readonly width: number
}

/** Rows stack at 480 points. A supplied onCopy delegates the write and its feedback to the
 * owner. Otherwise the desktop clipboard layer handles it and a failed write stays visible. */
export const DesktopDescriptionList = <M, R = never>(h: Native.H<M>, options: DesktopDescriptionListOptions<M, R>) => {
	const { type, color, space, corner, stroke } = themeOf(h)
	const columns = options.layout === "columns"
	const inner = options.width - (options.boxed ? 2 * (space.lg + stroke.hairline) : 0)
	const side = !columns && inner > 480
	const track = recordColumns(inner, space.xl, 176, options.items.length)
	const label = t(h, "descriptionList.copy")
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label).prop("testID", options.testID).style({ minWidth: 0,
		...(options.boxed && { borderWidth: stroke.hairline, borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel,
			paddingHorizontal: space.lg, paddingVertical: columns ? space.lg : 0 }),
		...(columns && { flexDirection: "row", flexWrap: "wrap", columnGap: space.xl, rowGap: space.lg }),
	}).children(options.items.map((item, index) => {
		const accessibleName = `${label} ${item.term.toLowerCase()}`
		const copy = item.copy === undefined ? null : options.onCopy === undefined
			? DesktopCopyButton(h, { key: `copy:${index}`, props: { label, accessibleName, value: item.copy, emphasis: "ghost", iconOnly: true } })
			: DesktopButton(h, { label, accessibilityLabel: accessibleName, emphasis: "ghost", iconOnly: true,
				icon: Icon(h, "copy", { size: 16, color: color.muted }), onPress: options.onCopy(item.copy) })
		const name = typeof item.value === "string" && copy === null
			? `${item.term}: ${item.value}${item.hint === undefined ? "" : `, ${item.hint}`}` : undefined
		return h.view.key(`${index}:${item.term}`).prop("role", "listitem").prop("accessible", name === undefined ? undefined : true)
			.prop("accessibilityLabel", name).style({ minWidth: 0, flexDirection: side ? "row" : "column", gap: side ? space.lg : space.xs,
				...(columns ? { width: track.width } : { paddingVertical: space.sm, borderTopWidth: index ? stroke.hairline : 0, borderColor: color.line }),
			}).children(
				h.text.style({ ...type.meta, color: color.muted, ...(side && { width: "30%" }) }).children(item.term),
				h.view.style({ flexDirection: "row", alignItems: "flex-start", gap: space.sm, minWidth: 0, ...(side && { flex: 1 }) }).children(
					h.view.style({ flex: 1, minWidth: 0, gap: space.xxs }).children(
						typeof item.value === "string" ? h.text.prop("selectable", true).style({ ...type.body, color: color.fg }).children(item.value) : item.value,
						item.hint !== undefined && h.text.style({ ...type.meta, color: color.muted }).children(item.hint)),
					copy !== null && h.view.style({ flexShrink: 1, maxWidth: "50%" }).children(copy)),
			)
	}))
}
