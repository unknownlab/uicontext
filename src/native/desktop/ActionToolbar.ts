import type * as Native from "@effect/ui-native/Native"
import { ActionToolbar, type ActionToolbarOptions } from "../ActionToolbar.ts"
import { DesktopButton } from "./Button.ts"

/** Show the application's key bindings beside the commands without installing a window listener. */
export const DesktopActionToolbar = <M>(h: Native.H<M>, options: ActionToolbarOptions<M>) => ActionToolbar(h, options, DesktopButton)
