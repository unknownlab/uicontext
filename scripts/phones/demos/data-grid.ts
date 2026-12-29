import { DataGrid, recordState, recordStep } from "../../../src/native/DataGrid.ts"
import type { DataGridProps } from "../../../src/DataGrid.core.ts"
import { screen } from "../demo.ts"

const sample: DataGridProps = { label: "Launch", fields: [{ key: "done", label: "Done", kind: "checkbox" }],
	records: ["Design", "Build", "Review"].map((title, i) => ({ id: title, title, values: { done: i === 0 } })), title: { label: "Task", width: 140, editable: true } }
export default screen((h, s) => {
	const { props, state } = s.get("grid", { props: sample, state: recordState() })
	return DataGrid(h, props, { state, send: (intent) => {
		const result = recordStep({ kind: "grid", props }, state, intent, "preview")
		const event = result.event
		const next = event?._tag === "RequestedView" ? { ...props, view: event.view } : event?._tag === "RequestedEdit" ? { ...props,
			records: props.records.map((r) => r.id !== event.item ? r : event.key === "title" ? { ...r, title: String(event.value) } : { ...r, values: { ...r.values, [event.key]: event.value } }) } : props
		return s.to("grid", { props: next, state: result.state })
	} })
})
