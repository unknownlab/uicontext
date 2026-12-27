import * as Native from "@effect/ui-native/Native"
import { Context } from "effect"
import { Subscription } from "effect/ui"
import { CommandMenuMessage as Msg } from "../../CommandMenu.core.ts"

export { editor as Query, list as List, focusEditor as FocusQuery, reveal as Reveal } from "./Reveal.ts"

// This single-window consumer is the only owner of the shortcut list. The GPUI
// TurboModule replaces the whole list; don't do this per library component.
const id = "uicontext.palette"
export const commandKey = (enabled: boolean) =>
	Subscription.direct<boolean, Msg>("UiContext.GPUI.Commands", undefined, enabled, (context, { enter, emit }) => {
		const device = Context.get(context, Native.Device)
		const shortcuts = device.module("GpuiShortcuts")
		if (!shortcuts) return () => {}
		const off = device.on("gpuiDesktop:shortcut", (event) => {
			if (event.id === id)
				enter((active) => {
					if (active) emit(Msg.PressedOpenShortcut())
				})
		})
		const report = (error: unknown) => console.warn("GPUI shortcut installation failed", error)
		shortcuts.shortcutInstall([{ id, keys: "mod+k", enabled: true, allowInTextInput: true, global: false }]).catch(report)
		return () => {
			off()
			shortcuts.shortcutInstall([]).catch(report)
		}
	})
