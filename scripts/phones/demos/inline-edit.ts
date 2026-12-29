import { InlineEdit } from "../../../src/native/InlineEdit.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => InlineEdit(h, { props: { label: "Project", value: s.get("name", "Design review"), size: "title" },
	onEmit: { Committed: ({ value }) => s.to("name", value) } }))
