import { Gauge } from "../../../src/native/Gauge.ts"
import { screen } from "../demo.ts"

export default screen((h) => Gauge(h, { label: "Latency (ms)", value: 230, max: 400, target: 200, bands: [
	{ upTo: 200, label: "Good", tone: "good" }, { upTo: 300, label: "Slow", tone: "warning" }, { upTo: 400, label: "Critical", tone: "danger" },
] }))
