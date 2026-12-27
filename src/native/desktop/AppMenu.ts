import * as Native from "@effect/ui-native/Native"
import { Context } from "effect"
import { Subscription } from "effect/ui"

export type MenuAction<M> = {
	readonly id: string
	readonly label: string
	readonly accelerator?: string
	readonly checked?: boolean
	/** No message means disabled. Actions are resolved against the latest render. */
	readonly message?: M
}
export type MenuGroup<M> = { readonly label: string; readonly items: ReadonlyArray<MenuAction<M> | "separator"> }

/** One owner per application. The app supplies just its commands; GPUI keeps the platform roles. */
export function applicationMenu<M>(groups: ReadonlyArray<MenuGroup<M>>) {
	const messages = new Map<string, M | undefined>()
	const spec = groups.map(({ label, items }) => ({
		type: "submenu",
		label,
		items: items.map((item) => {
			if (item === "separator") return { type: "separator" }
			const { message, ...props } = item
			if (!item.id || item.id.startsWith("role:") || messages.has(item.id)) throw new Error(`Invalid application menu ID: ${item.id}`)
			messages.set(item.id, message)
			return { ...props, enabled: message !== undefined }
		}),
	}))
	// The key includes presentation, never the message payload or user data.
	return Subscription.direct<typeof messages, M>("UiContext.GPUI.AppMenu", [JSON.stringify(spec)], messages, (context, controls) => {
		const device = Context.get(context, Native.Device)
		const bridge = device.module("GpuiAppMenu")
		if (!bridge?.menuSetApplicationMenu) return () => {}
		const report = (error: unknown) => console.warn("Application menu unavailable", error)
		const off = device.on("gpuiDesktop:menuPress", (event) => {
			if (!controls.drawn() || typeof event?.id !== "string") return
			controls.enter((current) => {
				const action = current.get(event.id)
				if (action !== undefined) controls.emit(action)
			})
		})
		const role = (role: string) => ({ type: "role", role })
		bridge.menuSetApplicationMenu([role("appMenu"), role("editMenu"), ...spec, role("windowMenu")]).catch(report)
		return () => {
			off()
			bridge.menuSetApplicationMenu(null).catch(report)
		}
	})
}
