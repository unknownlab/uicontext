import { DashboardGrid } from "../../../src/native/DashboardGrid.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { screen } from "../demo.ts"

const initial = ["Orders", "Revenue"].map((id, column) => ({ id, row: 0, column, width: 1, height: 1 }))
export default screen((h, s) => {
	const theme = themeOf(h)
	return DashboardGrid(h, { label: "Store", width: 320, columns: 2, rowHeight: 88,
		cards: initial.map(({ id }) => ({ id, label: id, content: () => h.view.style({ flex: 1, backgroundColor: theme.color.panel, padding: theme.space.md }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(id),
			h.text.style({ ...theme.type.section, color: theme.color.fg }).children(id === "Orders" ? "126" : "$4,250")) })),
		layout: s.get("layout", initial), onChange: s.set("layout") })
})
