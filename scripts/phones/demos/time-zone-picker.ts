import { TimeZonePicker } from "../../../src/native/TimeZonePicker.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => TimeZonePicker(h, {
	props: { label: "Calendar time zone", value: s.get("zone", "Asia/Tokyo"), localZone: "Europe/London", now: "2026-03-01T10:00:00Z", locale: "en-US" },
	onEmit: { RequestedChange: ({ value }) => s.to("zone", value) },
}))
