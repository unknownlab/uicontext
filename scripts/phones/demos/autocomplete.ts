import { Autocomplete } from "../../../src/native/Autocomplete.ts"
import { screen } from "../demo.ts"

const suggestions = ["Montréal", "Monterrey", "Amsterdam", "Boston"].map((label) => ({ value: label, label }))
export default screen((h, s) => Autocomplete(h, {
	props: { label: "Home town", placeholder: "Any town", value: s.get("text", "Mon"), suggestions },
	onEmit: { RequestedChange: ({ value }) => s.to("text", value) },
}))
