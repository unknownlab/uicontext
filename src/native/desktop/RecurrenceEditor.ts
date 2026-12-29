import { scheduleEditor } from "../RecurrenceEditor.ts"
import { DesktopButton } from "./Button.ts"
import { ContactField } from "./ContactField.ts"

export const DesktopRecurrenceEditor = scheduleEditor(DesktopButton, ContactField)
