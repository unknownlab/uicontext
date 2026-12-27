import * as Native from "@effect/ui-native/Native"
import { Context, Effect, Option, Schema } from "effect"
import { Command, Component, Renderer, Subscription } from "effect/ui"
import { CommandMenuMessage as Msg } from "../../CommandMenu.core.ts"

export const Query = Native.ref("GpuiQuery")
export const List = Native.ref("GpuiCommandList")
export const Reveal = Command.make("Gpui.Reveal", { args: { y: Schema.Finite } }, ({ y }) =>
	Effect.gen(function* () {
		const node = yield* Renderer.Refs.use((refs) => refs.lookup(List))
		const host = yield* Effect.serviceOption(Native.Host)
		if (Option.isSome(node) && Option.isSome(host)) host.value.scrollTo(node.value, 0, Math.max(0, y), false)
		return Component.noop
	}),
)
// autoFocus alone doesn't focus a GPUI TextInput. Ask Fabric after mounting it.
export const FocusQuery = Command.make("Gpui.FocusQuery", { args: {} }, () =>
	Effect.gen(function* () {
		const node = yield* Renderer.Refs.use((refs) => refs.lookup(Query))
		const host = yield* Effect.serviceOption(Native.Host)
		if (Option.isSome(node) && Option.isSome(host)) host.value.focus(node.value)
		return Component.noop
	}),
)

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
