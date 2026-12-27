import { ActionToolbar } from "../../../src/native/ActionToolbar.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => ActionToolbar(h, {
	label: "Format", framed: true,
	items: [{ value: "bold", label: "Bold", pressed: s.get("bold", true) }, { value: "italic", label: "Italic", pressed: s.get("italic", false) },
		{ kind: "separator" }, { value: "reset", label: "Clear" }],
	onPress: (value, pressed) => pressed === undefined ? s.put({ bold: false, italic: false }) : s.to(value, pressed),
}))
