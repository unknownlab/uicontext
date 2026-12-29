import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { TextField } from "./TextField.ts"
import { transferPanels } from "./TransferPanels.ts"

export { TransferItem, TransferListEvents, TransferListProps } from "../TransferList.core.ts"

export const TransferList = transferPanels(false, Button, Checkbox, (h, field) => TextField(h, {
	...field, testID: field.id, hideLabel: true, autoCorrect: false, autoCapitalize: "none",
}))
