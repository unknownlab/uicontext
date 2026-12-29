import { OrgChart } from "../../../src/native/OrgChart.ts"
import { screen } from "../demo.ts"

const people = [
	{ id: "a", manager: null, name: "Ana", title: "Head of design" },
	{ id: "b", manager: "a", name: "Lee", title: "Product designer" },
	{ id: "c", manager: "a", name: "Kim", title: "Researcher" },
]
export default screen((h, s) => OrgChart(h, { props: { label: "Design", people, value: s.get("person", "b") }, onEmit: {
	RequestedChange: ({ value }) => s.to("person", value), RequestedOpen: ({ id }) => s.to("person", id),
} }))
