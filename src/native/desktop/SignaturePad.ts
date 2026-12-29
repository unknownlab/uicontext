import { inkEditor } from "../SignaturePad.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

export const DesktopSignaturePad = inkEditor(DesktopButton, DesktopField)
