import { handoffForm } from "../Handoff.ts"
import { TextField } from "../TextField.ts"
import { ContactField } from "./ContactField.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopRadioGroup } from "./RadioGroup.ts"

export const DesktopHandoff = handoffForm(DesktopRadioGroup, (h, field) => field.multiline ? TextField(h, field) : ContactField(h, field), DesktopButton)
