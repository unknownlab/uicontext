import { reportingTree } from "../OrgChart.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

export const DesktopOrgChart = reportingTree(DesktopButton, DesktopField)
