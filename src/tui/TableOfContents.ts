import type { OpenTui } from "@effect/ui-opentui"
import { type ContentsOptions, contentsRows, contentsTitle } from "../TableOfContents.core.ts"
import { actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export const contentsItems = <M>(options: ContentsOptions<M>) => ({ options, items: contentsRows(options).map((row, y) => ({
	id: row.id, x: 0, y, label: `${"  ".repeat(row.depth)}${row.active ? "✓ " : ""}${row.text}`, activate: row.activate,
})) })

export const TableOfContents = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof contentsItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(contentsTitle(h, list.options.title)),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible, list.options.current ?? undefined))
