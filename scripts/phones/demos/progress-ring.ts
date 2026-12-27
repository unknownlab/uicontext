import { ProgressRing, RadialChart } from "../../../src/native/Radial.ts"
import { screen } from "../demo.ts"

export default screen((h) => ProgressRing(h, { label: "Occupied seats", caption: "seats", value: 64, max: 80 }),
	(h) => RadialChart(h, { label: "Goals", rings: [
		{ id: "pages", label: "Pages", value: 7, max: 8 }, { id: "tasks", label: "Tasks", value: 12, max: 20 }, { id: "hours", label: "Hours", value: 24, max: 20 },
	] }))
