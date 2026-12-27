import { Funnel } from "../../../src/native/Funnel.ts"
import { screen } from "../demo.ts"

const steps = [{ id: "views", label: "Viewed", value: 640 }, { id: "bag", label: "Added to bag", value: 160 }, { id: "paid", label: "Purchased", value: 120 }]
export default screen((h, s) => Funnel(h, { label: "Checkout", steps, selected: s.get("step", "bag"), select: s.set("step") }))
