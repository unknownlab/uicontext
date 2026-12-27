import type * as Native from "@effect/ui-native/Native"
import { ButtonGroup, type ButtonGroupOptions } from "../ButtonGroup.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopButtonGroup = <M>(h: Native.H<M>, options: ButtonGroupOptions<M>) =>
	ButtonGroup(h, { ...options, size: options.size ?? "sm" }, DesktopButton)
