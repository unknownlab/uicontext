import { inlineEditor } from "../InlineEdit.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

export const DesktopInlineEdit = inlineEditor(DesktopButton, (h, field) => DesktopField(h, field).ref(field.inputRef))
