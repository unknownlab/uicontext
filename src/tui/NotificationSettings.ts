import { cellKey, channelState, emailEnabled, lockedOf, NotificationSettingsMessage as Msg, type NotificationSettingsProps } from "../blocks/saas/NotificationSettings.core.ts"
import type { WorkspaceRow } from "../blocks/WorkspaceRows.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export { NotificationSettingsLogic } from "../blocks/saas/NotificationSettings.core.ts"
export const notificationSettingsItems = <M>(props: NotificationSettingsProps, send: (msg: typeof Msg.Type) => M, columns: number) => {
	const rows: WorkspaceRow<M>[] = []
	if (props.error) rows.push({ id: "error", label: props.error })
	for (const { id, label } of props.channels) {
		const { all, mixed, keys } = channelState(props, id)
		rows.push({ id: `all:${id}`, label: `${all ? "☑" : mixed ? "◩" : "☐"} All ${label}`, disabled: !keys.length, press: () => send(Msg.ToggledColumn({ channel: id, on: !all })) })
	}
	const active = new Set(props.on)
	for (const group of props.groups) for (const event of group.events) {
		rows.push({ id: `event:${event.id}`, label: [group.title, event.label, event.description].filter(Boolean).join(" · ") })
		for (const channel of props.channels) {
			const key = cellKey(event.id, channel.id)
			const disabled = lockedOf(event, channel.id)
			rows.push({ id: `cell:${key}`, label: `${active.has(key) ? "☑" : "☐"} ${channel.label}${disabled ? ` · ${event.locked?.reason}` : ""}`, disabled,
				press: () => send(Msg.ToggledCell({ event: event.id, channel: channel.id, on: !active.has(key) })) })
		}
	}
	const digest = emailEnabled(props)
	if (!digest) rows.push({ id: "hint", label: "Turn on an email notification above to get a digest." })
	for (const o of props.digestOptions) rows.push({ id: `digest:${o.value}`, label: `${props.digest === o.value ? "●" : "○"} Digest: ${o.label}`, disabled: !digest, press: () => send(Msg.PickedDigest({ digest: o.value })) })
	return workspaceItems("Notifications", rows, columns)
}
export const NotificationSettings = Contact
