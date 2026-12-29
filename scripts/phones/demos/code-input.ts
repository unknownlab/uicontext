import { CodeInput } from "../../../src/native/CodeInput.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const value = s.get("code", "{\n  \"name\": \"Field notes\",\n}")
	return CodeInput(h, { value, onInput: s.set("code"), label: "Settings", language: "json", wrap: true,
		problems: value.includes(",\n}") ? [{ line: 2, message: "Remove the trailing comma", tone: "error" }] : [] })
})
