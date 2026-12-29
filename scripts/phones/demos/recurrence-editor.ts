import { RecurrenceEditor, weekdayMornings } from "../../../src/native/RecurrenceEditor.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => RecurrenceEditor(h, { props: { label: "Standup", value: s.get("rule", weekdayMornings("2026-03-02")),
	from: "2026-03-02T08:00", preview: 2, timeZone: "Europe/Paris" }, onEmit: { RequestedChange: ({ value }) => s.to("rule", value) } }))
