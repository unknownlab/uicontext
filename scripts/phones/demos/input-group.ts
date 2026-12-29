import { InputAddons } from "../../../src/native/InputGroup.ts"
import { TextField } from "../../../src/native/TextField.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const value = s.get("amount", "24")
	return InputAddons(h, { start: [{ text: "USD" }], end: [{ button: { label: "Clear", onPress: s.to("amount", ""), disabled: !value } }] },
		TextField(h, { label: "Price in dollars", hideLabel: true, keyboard: "decimal-pad", value, onChange: s.set("amount") }))
})
