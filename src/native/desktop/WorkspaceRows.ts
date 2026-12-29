import { workspaceRenderer } from "../WorkspaceRows.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

export const DesktopWorkspaceRows = workspaceRenderer(DesktopButton, DesktopField)
