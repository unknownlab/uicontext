import { PhoneInput } from "../../../src/native/PhoneInput.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => PhoneInput(h, {
	props: { label: "Mobile", value: s.get("value", "+447700900123"), countries: ["GB", "CA", "DE", "FR", "JP", "US"] },
	onEmit: { RequestedChange: ({ value }) => s.to("value", value) },
}))
