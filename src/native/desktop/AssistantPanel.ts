import { assistantEditor } from "../AssistantPanel.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopSegmentedControl } from "./SegmentedControl.ts"

export const DesktopAssistantPanel = assistantEditor(DesktopButton, DesktopSegmentedControl)
