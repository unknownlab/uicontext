import { GroupHeader } from "../../../src/native/GroupHeader.ts"
import { rows, screen } from "../demo.ts"

export default screen((h, s) => {
	const open = s.get("open", true)
	return h.view.children(GroupHeader(h, { title: "In review", count: 2, open, onToggle: s.to("open", !open) }), open && rows(h, "Search shortcuts", "Export settings"))
})
