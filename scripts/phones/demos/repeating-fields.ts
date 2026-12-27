import { RepeatingFields } from "../../../src/native/RepeatingFields.ts"
import { TextField } from "../../../src/native/TextField.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const rows = s.get("rows", [{ id: "1", name: "Ada" }, { id: "2", name: "Alan" }])
	const next = s.get("next", 3)
	return RepeatingFields(h, {
		id: "people", legend: "Invite people", noun: "person", rows, min: 1, max: 4,
		row: (person) => TextField(h, { label: "Name", value: person.name, onChange: (name) => s.to("rows", rows.map((row) => row.id === person.id ? { ...row, name } : row)) }),
		onAdd: s.put({ next: next + 1, rows: [...rows, { id: String(next), name: "" }] }),
		onRemove: (id) => s.to("rows", rows.filter((item) => item.id !== id)),
		onMove: (id, index) => {
			const person = rows.find((row) => row.id === id)
			const rest = rows.filter((row) => row.id !== id)
			if (person) rest.splice(index, 0, person)
			return s.to("rows", rest)
		},
	})
})
