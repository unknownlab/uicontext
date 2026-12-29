import { ResizablePanels } from "../../../src/native/Resizable.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const sizes = s.get("sizes", [40, 60])
	return h.view.style({ height: 360 }).children(ResizablePanels(h, {
		label: "Mail", sizes, last: s.get("last", [40, 60]),
		panels: [
			{ id: "list", label: "Inbox", defaultSize: 40, collapsible: true, content: h.text.children("Inbox") },
			{ id: "detail", label: "Message", defaultSize: 60, content: h.text.children("Design review · Tomorrow at 10:00") },
		],
		onResize: (next) => s.put({ sizes: next, last: next.includes(0) ? sizes : next }),
	}))
})
