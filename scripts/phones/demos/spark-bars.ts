import { SparkBars } from "../../../src/native/SparkBars.ts"
import { revenue, rows, screen } from "../demo.ts"

export default screen(
	(h) => rows(h, "Monthly sales"), (h) => SparkBars(h, { label: "Sales", width: "fill", height: 72, values: revenue }),
	(h) => rows(h, "Weekly change"), (h) => SparkBars(h, { label: "Change", width: "fill", height: 52, values: [2, -3, 5, null, 2, -1, 4, 6] }),
)
