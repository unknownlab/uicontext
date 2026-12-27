import * as Native from "@effect/ui-native/Native"
import { Effect, Option, Schema } from "effect"
import { Command, Component, Renderer } from "effect/ui"

/** Each focused editor owns one list in its component's ref scope. */
export const list = Native.ref("GpuiCommandList")
export const editor = Native.ref("GpuiQuery")

// GPUI does not apply autoFocus when an editor is inserted into a mounted view.
export const focusEditor = Command.make("Gpui.FocusQuery", { args: {} }, () => Effect.gen(function* () {
	const node = yield* Renderer.Refs.use((refs) => refs.lookup(editor))
	const host = yield* Effect.serviceOption(Native.Host)
	if (Option.isSome(node) && Option.isSome(host)) host.value.focus(node.value)
	return Component.noop
}))

export const reveal = Command.make("Gpui.Reveal", { args: { y: Schema.Finite, x: Schema.optional(Schema.Finite) } }, ({ x, y }) => Effect.gen(function* () {
	const node = yield* Renderer.Refs.use((refs) => refs.lookup(list))
	const host = yield* Effect.serviceOption(Native.Host)
	if (Option.isSome(node) && Option.isSome(host)) host.value.scrollTo(node.value, Math.max(0, x ?? 0), Math.max(0, y), false)
	return Component.noop
}))
