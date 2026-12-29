import { TableOfContents } from "../../../src/native/TableOfContents.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => TableOfContents(h, {
	items: [{ id: "setup", text: "Setup" }, { id: "device", text: "On a device", level: 3 }, { id: "testing", text: "Testing" }],
	current: s.get("section", "device"), onSelect: (id) => s.to("section", id),
}))
