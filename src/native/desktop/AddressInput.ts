import { addressEditor } from "../AddressInput.ts"
import { DesktopButton } from "./Button.ts"
import { ContactField } from "./ContactField.ts"
import { DesktopCombobox } from "./Picker.ts"

export const DesktopAddressInput = addressEditor(DesktopCombobox, ContactField, DesktopButton)
