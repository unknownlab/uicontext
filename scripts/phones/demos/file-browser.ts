import type { FileBrowserProps } from "../../../src/FileBrowser.core.ts"
import { FileBrowser } from "../../../src/native/FileBrowser.ts"
import { only } from "../../../src/Emit.ts"
import { padded } from "../demo.ts"

const items: FileBrowserProps["items"] = [
	{ id: "design", name: "Design", kind: "folder", parent: null },
	{ id: "brief", name: "Launch brief.pdf", kind: "file", parent: "design", size: 43200 },
	{ id: "notes", name: "Notes.txt", kind: "file", parent: null, size: 1200 },
]
export default padded((h, s) => FileBrowser(h, {
	props: { items, label: "Team drive", value: s.get<string | null>("folder", null), readOnly: true },
	onEmit: only({ RequestedChange: ({ value }) => s.set("folder")(value) }),
}))
