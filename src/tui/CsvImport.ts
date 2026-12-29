import type { OpenTui } from "@effect/ui-opentui"
import { importControls, type ImportOptions } from "../CsvImport.core.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { actionRow, actionStrip, type Cursor } from "./Actions.ts"

export const csvItems = <M>(h: LabelOwner, props: ImportOptions<M>) => {
	const { lines, items } = importControls(h, props)
	return { lines, items: items.map((item, y) => ({ ...item, x: 0, y })) }
}
export const CsvImport = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof csvItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		list.lines.map((line, i) => h.text.key(String(i)).children(line)),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible))
