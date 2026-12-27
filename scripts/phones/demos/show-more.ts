import { ShowMore } from "../../../src/native/ShowMore.ts"
import { rows, screen } from "../demo.ts"

const items = ["API keys", "Preferences", "Usage", "Invoices", "Notifications", "Members", "Integrations"]
export default screen((h, s) => {
	const shown = s.get("shown", 3)
	return h.view.children(rows(h, ...items.slice(0, shown)), ShowMore(h, { noun: "item", step: 3, shown, total: items.length, onMore: s.to("shown", Math.min(items.length, shown + 3)) }))
})
