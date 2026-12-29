import { TransferList } from "../../../src/native/TransferList.ts"
import { screen } from "../demo.ts"

const items = ["Order", "Date", "Status", "Customer", "Total"].map((label) => ({ id: label, label, disabled: label === "Order" }))
export default screen((h, s) => TransferList(h, {
	props: { items, chosen: s.get("columns", ["Order", "Date", "Total"]), titles: ["Available", "Report columns"] },
	onEmit: { RequestedChange: ({ chosen }) => s.to("columns", chosen) },
}))
