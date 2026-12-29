import { sortControls } from "../SortableList.ts"
import { DesktopButton } from "./Button.ts"
export { moveItem } from "../../SortableList.core.ts"

export const DesktopSortableList = sortControls(DesktopButton, true)
