import { fixedFrame, inputFrame } from "../InputGroup.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopKbd } from "./Kbd.ts"

export const DesktopInputAddons = inputFrame(DesktopButton, DesktopKbd)
export const DesktopInputGroup = fixedFrame(DesktopInputAddons)
