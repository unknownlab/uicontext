import { SplitView } from "../../../src/native/SplitView.ts"
import { Button } from "../../../src/native/Button.ts"
import { rows, scene } from "../demo.ts"

export default scene((h, s) => {
	const title = s.get("open", "")
	return SplitView(h, { listLabel: "Inbox", detailLabel: "Letter", backLabel: "Inbox", open: !!title, onBack: s.to("open", ""),
		list: h.view.children(["Design review", "Travel plans", "Reading group"].map((item) => Button(h, { label: item, onPress: s.to("open", item) }).key(item))),
		detail: title ? rows(h, title, "Sent by Ada Lovelace") : rows(h, "Choose a letter"),
	})
})
