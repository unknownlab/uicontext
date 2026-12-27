import { DateDivider } from "../../../src/native/DateDivider.ts"
import { rows, screen } from "../demo.ts"

export default screen(
	(h) => DateDivider(h, { label: "Yesterday" }), (h) => rows(h, "Shared the first draft"),
	(h) => DateDivider(h, { label: "Today" }), (h) => rows(h, "Two new comments", "Ready for review"),
)
