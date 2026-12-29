import type { OpenTui } from "@effect/ui-opentui"
import { agentOptions, handing, HandoffMessage as Msg, type HandoffModel, type HandoffProps, handoffProblem, handRefusal, pickedAgent } from "../Handoff.core.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { handoffLabels } from "../locale/en/handoff.ts"
import { Contact, type ContactRow } from "./Contact.ts"
import type { Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(handoffLabels)
export const handoffItems = <M>(h: LabelOwner, props: HandoffProps, model: HandoffModel, send: (msg: typeof Msg.Type) => M) => {
	const disabled = handing(props)
	const found = pickedAgent(props, model)
	const coding = found?.agent.coding ?? true
	const agents = agentOptions(props)
	const items: ContactRow<M>[] = []
	const add = (id: string, label: string, msg: typeof Msg.Type) => items.push({ id, label, disabled, x: 0, y: items.length, activate: () => send(msg) })
	const field = (key: "branch" | "base" | "instructions", label: string) => items.push({ id: key, label, x: 0, y: items.length,
		value: model[key], disabled, control: true, onChange: (value: string) => send(Msg.EditedField({ field: key, value })) })
	for (const agent of agents) add(`agent:${agent.value}`, `${agent.value === model.picked ? "✓ " : ""}${agent.label}`, Msg.PickedAgent({ value: agent.value }))
	if (agents.length) {
		if (coding) {
			if (props.repositories?.length) for (const value of ["", ...props.repositories]) add(`repository:${value}`,
				`${value === model.repository ? "✓ " : ""}${value || t(h, "handoff.agentChooses")}`, Msg.EditedField({ field: "repository", value }))
			field("branch", t(h, "handoff.branch"))
			field("base", t(h, "handoff.base"))
		}
		field("instructions", t(h, coding ? "handoff.know" : "handoff.do"))
		add("send", disabled ? t(h, "handoff.handing") : found ? t(h, "handoff.hand", { agent: found.agent.name }) : t(h, "handoff.handNone"), Msg.SubmittedHand())
	}
	const problem = model.tried ? handoffProblem(props.offers, model.picked, model.instructions) : null
	const error = problem ? t(h, problem === "pick" ? "handoff.pick" : "handoff.say") : handRefusal(props)
	const notes = props.offers.filter((offer) => offer.state === "unreachable").map((offer) => t(h, "handoff.unreachable", { app: offer.app.name }))
	if (props.notConnected?.length) notes.push(t(h, "handoff.notConnected", { apps: props.notConnected.map((app) => app.name).join(", ") }))
	return { label: t(h, agents.length ? "handoff.agents" : "handoff.none"), items, notes, error, preview: agents.length ? t(h, "handoff.given") : "" }
}
export const Handoff = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof handoffItems<M>>, height: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(Contact(h, at, list, height - list.notes.length - Number(!!list.error)),
		!!list.error && h.text.style({ fg: tone.danger }).children(list.error),
		list.notes.map((note) => h.text.key(note).style({ fg: tone.muted }).children(note)))
