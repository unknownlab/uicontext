import { Open } from "@effect/ui-native/kit/Linking"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { Command, UiSchema } from "effect/ui"
import { firstOpen, WelcomeChecklistLogic, WelcomeChecklistMessage as Msg } from "../blocks/saas/WelcomeChecklist.core.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { GroupHeader } from "./GroupHeader.ts"
import { Progress } from "./Progress.ts"
import { themeOf } from "./Theme.ts"

export { ChecklistStep, HelpLink, WelcomeChecklistProps, WelcomeChecklistEvents, firstOpen } from "../blocks/saas/WelcomeChecklist.core.ts"
const Links = UiSchema.TaggedEnum({ OpenHelp: { id: Schema.String } })

/** The parent routes steps by ID, even when the browser action uses a relative URL. Help is
 * external: only an HTTPS destination still present in the current props may leave the app. */
export const WelcomeChecklist = Native.component(WelcomeChecklistLogic, { message: Links }).make({
	update: { OpenHelp: ($, { id }) => {
		const url = $.props.help?.find((link) => link.id === id)?.href
		return url?.startsWith("https://") ? $.run(Open.make({ url }).pipe(Command.asNoop)) : $.model
	} },
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const done = props.steps.filter((step) => step.done).length
		const total = props.steps.length
		const all = total > 0 && done === total
		const current = props.steps.some(({ id }) => id === model.open) ? model.open : firstOpen(props.steps)
		const body = { ...theme.type.body, color: theme.color.muted }
		return h.view.style({ gap: theme.space.md }).children(
			h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(all ? `${props.workspace} is ready` : `Welcome, ${props.name}`),
			h.text.style(body).children(all ? "Everything on the list is done." : `A few steps get ${props.workspace} ready for your team.`),
			total > 0 && Progress(h, { value: done, max: total, label: "Steps done", valueText: `${done} of ${total}`, showValue: true }),
			props.steps.map(({ id, title, action, description, done, duration }) => {
				const open = current === id
				return h.view.key(id).style({ gap: theme.space.xs, padding: theme.space.md, backgroundColor: theme.color.panel, borderRadius: theme.corner.card }).children(
					GroupHeader(h, { title, open, onToggle: Msg.ClickedStep({ id }), end: Checkbox(h, { ariaLabel: `${title}: done`, checked: done, onToggle: (done) => Msg.ClickedTick({ id, done }) }) }),
					open && h.text.style(body).children(description, duration ? ` · ${duration}` : ""),
					open && Button(h, { label: action.label, onPress: Msg.ClickedAction({ id }), tone: "primary" }),
				)
			}),
			props.help?.map((link) => h.view.key(`help:${link.id}`).children(
				Button(h, { label: link.title, onPress: Links.OpenHelp({ id: link.id }), disabled: !link.href.startsWith("https://"), emphasis: "ghost" }),
				h.text.style(body).children(link.description),
			)),
			Button(h, { label: all ? "Hide this page" : "Hide checklist", onPress: Msg.ClickedHide(), emphasis: "ghost" }),
		)
	},
})
