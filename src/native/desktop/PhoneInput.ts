import { phoneEditor } from "../PhoneInput.ts"
import { ContactField } from "./ContactField.ts"
import { DesktopCombobox } from "./Picker.ts"

export const DesktopPhoneInput = phoneEditor(DesktopCombobox, ContactField)
