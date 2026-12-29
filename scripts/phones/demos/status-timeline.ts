import { StatusTimeline } from "../../../src/native/StatusTimeline.ts"
import { screen } from "../demo.ts"

export default screen((h) => StatusTimeline(h, { label: "Shipment", steps: [
	{ title: "Packed", state: "done", time: "09:00" }, { title: "In transit", state: "current", description: "Expected tomorrow" },
	{ title: "Delivered", state: "upcoming" },
] }))
