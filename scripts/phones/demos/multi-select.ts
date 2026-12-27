import { MultiSelect } from "../../../src/native/MultiSelect.ts"
import { screen } from "../demo.ts"

const options = ["Berlin", "Lisbon", "Kyoto", "Oslo", "New York"].map((label) => ({ label, value: label, disabled: label === "Oslo" }))
export default screen((h, s) => MultiSelect(h, {
	props: { label: "Offices", max: 3, options, selected: s.get("cities", ["Berlin", "Kyoto"]) },
	onEmit: { RequestedChange: ({ selected }) => s.to("cities", selected) },
}))
