import { DateTimePicker } from "../../../src/native/DateTimePicker.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => DateTimePicker(h, {
	props: { label: "Design review", now: "2026-03-01T10:00:00Z", value: s.get<string | null>("value", "2026-03-05T16:30"), zonePicker: true,
		timeZone: s.get("timeZone", "Europe/London"), localZone: "America/New_York", locale: "en-US" },
	onEmit: { RequestedChange: ({ value, timeZone }) => s.put({ value, timeZone }) },
}))
