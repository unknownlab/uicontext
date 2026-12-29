import { TreeSelect } from "../../../src/native/TreeSelect.ts"
import { screen } from "../demo.ts"

const nodes = [
	{ id: "eng", label: "Engineering", parent: null },
	{ id: "app", label: "Application", parent: "eng" },
	{ id: "infra", label: "Infrastructure", parent: "eng" },
	{ id: "design", label: "Design", parent: null },
]
export default screen((h, s) => TreeSelect(h, {
	props: { label: "Teams", nodes, multiple: true, value: s.get("teams", ["app"]) },
	onEmit: { RequestedChange: ({ value }) => s.to("teams", value) },
}))
