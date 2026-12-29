import { transferPanels } from "../TransferPanels.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopCheckbox } from "./Checkbox.ts"
import { DesktopField } from "./TextField.ts"

export const DesktopTransferList = transferPanels(true, DesktopButton, DesktopCheckbox, DesktopField)
