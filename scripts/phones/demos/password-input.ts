import { PasswordInput } from "../../../src/native/PasswordInput.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => PasswordInput(h, {
	label: "Sample password", value: s.get("value", "example only"), shown: s.get("show", false),
	onInput: s.set("value"), onToggleShown: s.to("show", !s.get("show", false)),
}))
