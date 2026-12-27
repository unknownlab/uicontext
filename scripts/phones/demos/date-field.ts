import { DateField } from "../../../src/native/DateField.ts"
import { padded } from "../demo.ts"

export default padded((h) => DateField(h, { props: { label: "Due date", value: "2027-03-31", locale: "en-US", today: "2026-12-07" } }))
