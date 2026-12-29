import * as Native from "@effect/ui-native/Native"
import { NotificationSettingsLogic, NotificationSettingsMessage as Msg, cellKey, channelState, emailEnabled, lockedOf } from "../blocks/saas/NotificationSettings.core.ts"
import { Checkbox as NativeCheckbox } from "./Checkbox.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { RadioGroup as NativeRadios } from "./RadioGroup.ts"
import { SettingsBody, SettingsSection } from "./Settings.ts"
import { themeOf } from "./Theme.ts"

export { NotificationSettingsProps, NotificationSettingsEvents, NotificationChannel, NotificationEvent, NotificationGroup } from "../blocks/saas/NotificationSettings.core.ts"

/** A whole channel, then each event with its switches. Required channels do not count towards
 * mixed state and cannot be changed through either the individual or bulk path. */
export const notificationEditor = (Checkbox: typeof NativeCheckbox, RadioGroup: typeof NativeRadios) => Native.component(NotificationSettingsLogic).make({
	view: (h) => {
		const props = h.props
		const theme = themeOf(h)
		const active = new Set(props.on)
		const digest = emailEnabled(props)
		const section = props.headingLevel === 2 ? 3 : 2
		return SettingsBody(h, {
			title: "Notifications", headingLevel: props.headingLevel, lead: "Choose what reaches you, and where.",
			children: [
				props.error != null && InlineNotice(h, { tone: "danger", text: props.error }),
				SettingsSection(h, { title: "All activity", headingLevel: section, children: props.channels.map(({ id, label }) => {
					const { keys, all, mixed } = channelState(props, id)
					return Checkbox(h, { key: id, label: `All ${label.toLowerCase()} notifications`, checked: all, indeterminate: mixed,
						disabled: !keys.length, onToggle: (on) => Msg.ToggledColumn({ channel: id, on }) })
				}) }),
				...props.groups.map((group) => SettingsSection(h, {
					title: group.title, headingLevel: section,
					children: group.events.map((event) => h.view.key(event.id).style({ gap: theme.space.xs, paddingVertical: theme.space.sm }).children(
						h.text.style({ ...theme.type.control, color: theme.color.fg }).children(event.label),
						event.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(event.description),
						props.channels.map((channel) => {
							const key = cellKey(event.id, channel.id)
							const locked = lockedOf(event, channel.id)
							return Checkbox(h, { key, testID: key, label: `${event.label}: ${channel.label}`, checked: active.has(key), disabled: locked,
								description: locked ? event.locked?.reason : undefined, onToggle: (on) => Msg.ToggledCell({ event: event.id, channel: channel.id, on }) })
						}),
					)),
				}).key(group.title)),
				SettingsSection(h, { title: "Email digest", headingLevel: section,
					description: digest ? "Activity you missed, gathered in one email." : "Turn on an email notification above to get a digest.",
					children: RadioGroup(h, { label: "Send a digest", value: props.digest, options: props.digestOptions, disabled: !digest, onChange: (digest) => Msg.PickedDigest({ digest }) }),
				}),
			],
		})
	},
})
export const NotificationSettings = notificationEditor(NativeCheckbox, NativeRadios)
