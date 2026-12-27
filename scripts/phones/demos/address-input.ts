import { AddressInput } from "../../../src/native/AddressInput.ts"
import { screen } from "../demo.ts"

const initial = { country: "GB", line1: "42 Green Lane", line2: "", city: "London", postal: "SW1A 1AA", region: "" }
export default screen((h, s) => AddressInput(h, {
	props: { label: "Shipping address", value: s.get("address", initial), countries: ["GB", "CA", "DE", "JP", "US"] },
	onEmit: (event) => event._tag === "RequestedChange" ? s.to("address", event.value) : undefined,
}))
