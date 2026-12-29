import { labels, type LabelOwner } from "./locale/labels.ts"
import { tableOfContentsLabels } from "./locale/en/tableOfContents.ts"

export interface TableOfContentsItem {
	readonly id: string
	readonly text: string
	readonly level?: number | undefined
	readonly href?: string | undefined
}
export interface ContentsOptions<M> {
	readonly items: readonly TableOfContentsItem[]
	readonly title?: string
	readonly current?: string | null
	/** The reader owns scrolling and reading focus. Preserve the heading ID across reflow. */
	readonly onSelect: (id: string, href?: string) => M
}

const { t } = labels(tableOfContentsLabels)
export const contentsTitle = (h: LabelOwner, title?: string) => title ?? t(h, "tableOfContents.title")
export const headingLevel = (items: readonly TableOfContentsItem[]) => items.reduce((min, item) => Math.min(min, item.level ?? 2), Infinity)
export const contentsRows = <M>(options: ContentsOptions<M>) => {
	const base = headingLevel(options.items)
	return options.items.map((item) => ({ ...item, depth: Math.max(0, Math.min(5, (item.level ?? 2) - base)),
		active: options.current === item.id, activate: () => options.onSelect(item.id, item.href) }))
}
