import { EmptyNote } from "../../../src/native/EmptyNote.ts"
import { rows, screen } from "../demo.ts"

export default screen((h, s) => s.get("ready", false) ? rows(h, "Example issue") : EmptyNote(h, {
	text: "No issues assigned yet", framed: true, action: { label: "Add an example", onPress: s.to("ready", true) },
}))
