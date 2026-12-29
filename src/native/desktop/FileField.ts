import { fileEditor } from "../FileField.ts"
import { DesktopButton } from "./Button.ts"

import { DesktopProgress } from "./Progress.ts"

export { checkFileField, FileFieldProps } from "../FileField.ts"

export const DesktopFileField = fileEditor(DesktopButton, DesktopProgress)
