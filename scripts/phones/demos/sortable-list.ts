import { moveItem, SortableList } from "../../../src/native/SortableList.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const items = s.get("items", ["Inbox", "Assigned", "Starred"].map((label) => ({ label, id: label })))
	return SortableList(h, { label: "Shortcuts", items, numbered: true, onReorder: (from, to) => s.to("items", moveItem(items, from, to)) })
})
