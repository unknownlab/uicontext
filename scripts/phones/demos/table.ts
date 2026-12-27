import { Table } from "../../../src/native/Table.ts"
import { screen } from "../demo.ts"

export default screen((h) => Table(h, {
	caption: "Open issues", rows: [{ team: "Product", count: 18 }, { team: "Design", count: 7 }, { team: "Support", count: 4 }],
	rowKey: (row) => row.team, empty: "No open issues", columns: [
		{ key: "team", heading: "Team", rowHeader: true, cell: (row) => row.team },
		{ key: "count", heading: "Issues", numeric: true, cell: (row) => row.count },
	],
}))
