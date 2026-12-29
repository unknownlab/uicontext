import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Command, Component, UiSchema } from "effect/ui"
import { addDays } from "../../../dates/DateMath.ts"
import { themeSource } from "../../../theme/key.ts"
import type { WorkspaceRow } from "../../../blocks/WorkspaceRows.ts"
import { clock, sampleNow } from "../../shared/clock.ts"
import { Reload } from "../../shared/Reload.ts"
import { atRisk, channels, company, type Customer, type CustomerDetail, digestOptions, groups, type Notice, type Overview, type Settings, statusLabel } from "../domain/Dashboard.ts"
import { dateOf, localDate, money, percent } from "../components/format.ts"
import { GetCustomer } from "../queries/GetCustomer.ts"
import { GetOverview } from "../queries/GetOverview.ts"
import { GetSettings } from "../queries/GetSettings.ts"
import { ListCustomers } from "../queries/ListCustomers.ts"
import { ListNotices } from "../queries/ListNotices.ts"
import { DashboardLive } from "../services/Dashboard.ts"
import { AddNote, ChangeSettings, MarkRead, RetryPayments, SetCancelled, SettingsChange } from "../writes.ts"

const Page = Schema.Literals(["Overview", "Customers", "Search", "Notifications", "Settings", "Customer", "Billing"])
const Pending = Schema.Union([Schema.TaggedStruct("Payments", { ids: Schema.Array(Schema.String) }), Schema.TaggedStruct("Plan", { id: Schema.String, cancelled: Schema.Boolean })])
const Model = Schema.Struct({ page: Page, account: Schema.NullOr(Schema.String), query: Schema.String, note: Schema.String, invite: Schema.String,
	now: Schema.String, days: Schema.Int, sort: Schema.Literals(["name", "mrr", "health"]), risk: Schema.Boolean,
	confirm: Schema.NullOr(Pending), busy: Schema.Boolean, feedback: Schema.String })
export type ConsoleModel = typeof Model.Type
export const ConsoleMessage = UiSchema.TaggedEnum({
	Navigated: { page: Page }, Opened: { id: Schema.String }, Searched: { text: Schema.String }, ToggledRisk: {}, Sorted: {}, Range: { days: Schema.Int },
	TypedNote: { text: Schema.String }, SavedNote: {}, TypedInvite: { text: Schema.String }, Invited: {}, Changed: { change: SettingsChange },
	Marked: { id: Schema.String, read: Schema.Boolean }, Asked: { pending: Pending }, Confirmed: {}, Canceled: {}, Retried: {},
	Finished: { feedback: Schema.String, clear: Schema.optional(Schema.Literals(["note", "invite"])) }, Failed: { reason: Schema.String }, Ticked: { now: Schema.String },
})
const Msg = ConsoleMessage
type Result<A> = AsyncResult.AsyncResult<A, unknown>
export interface Results {
	customers: Result<readonly Customer[]>
	detail: Result<CustomerDetail>
	overview: Result<Overview>
	notices: Result<readonly Notice[]>
	settings: Result<Settings>
}
export const accountRows = (customers: readonly Customer[], m: Pick<ConsoleModel, "query" | "sort" | "risk">) => {
	const needle = m.query.trim().toLowerCase()
	return customers.filter((c) => (!m.risk || atRisk(c)) &&
		`${c.name} ${c.domain} ${c.contact.email} ${c.plan}`.toLowerCase().includes(needle)).sort((a, b) =>
		m.sort === "name" ? a.name.localeCompare(b.name) : m.sort === "mrr" ? b.mrr - a.mrr : a.health - b.health)
}
const definition = Component.define({ name: "DashboardConsole", model: Model, message: Msg, reads: { theme: themeSource }, queries: {
	customers: { query: ListCustomers, args: () => ({}) }, notices: { query: ListNotices, args: () => ({}) }, settings: { query: GetSettings, args: () => ({}) },
	detail: { query: GetCustomer, args: ({ model }) => model.account === null ? undefined : { id: model.account } },
	overview: { query: GetOverview, args: ({ model }) => {
		const end = localDate(model.now)
		return { range: { start: addDays(end, 1 - model.days), end } }
	} },
} })
const completed = (feedback: string, clear?: "note" | "invite") => ({ onSuccess: () => Msg.Finished(clear ? { feedback, clear } : { feedback }), onFailure: (e: { reason: string }) => Msg.Failed({ reason: e.reason }) })
export const DashboardConsole = definition.logic({
	init: () => ({ page: "Overview" as const, account: null, query: "", note: "", invite: "", sort: "name" as const, risk: false, now: sampleNow, days: 30, busy: false, feedback: "", confirm: null }),
	subscriptions: () => [clock((now) => Msg.Ticked({ now }))],
	update: {
		Ticked: ($, { now }) => $.evolve({ now }),
		Retried: ($) => $.run(Reload.make()),
		Navigated: ($, { page }) => $.model.busy || $.model.confirm || ((page === "Customer" || page === "Billing") && !$.model.account) ? $.model : $.evolve({ page, feedback: "" }),
		Opened: ($, { id }) => $.model.busy || $.model.confirm || !AsyncResult.isSuccess($.queries.customers) || !$.queries.customers.value.some((c) => c.id === id) ? $.model :
			$.evolve({ account: id, page: "Customer" as const, note: id === $.model.account ? $.model.note : "", feedback: "" }),
		Searched: ($, { text }) => $.evolve({ query: text }),
		Sorted: ($) => $.evolve({ sort: $.model.sort === "name" ? "mrr" as const : $.model.sort === "mrr" ? "health" as const : "name" as const }),
		ToggledRisk: ($) => $.evolve({ risk: !$.model.risk }),
		Range: ($, { days }) => [7, 30, 90].includes(days) ? $.evolve({ days }) : $.model,
		TypedNote: ($, { text }) => $.model.busy ? $.model : $.evolve({ note: text }),
		SavedNote: ($) => {
			const { account, note, busy } = $.model
			if (busy || !account || !note.trim() || !AsyncResult.isSuccess($.queries.detail) || $.queries.detail.value.customer.id !== account) return $.model
			return $.evolve({ busy: true }).run(AddNote.make({ customer: account, body: note.trim() }).pipe(Command.match(completed("Note saved", "note"))))
		},
		Marked: ($, { id, read }) => $.model.busy || !AsyncResult.isSuccess($.queries.notices) || !$.queries.notices.value.some((n) => n.id === id && n.read !== read) ? $.model :
			$.evolve({ busy: true }).run(MarkRead.make({ ids: [id], read }).pipe(Command.map(() => Msg.Finished({ feedback: "Updated" })))),
		TypedInvite: ($, { text }) => $.model.busy ? $.model : $.evolve({ invite: text }),
		Invited: ($) => $.model.busy || !$.model.invite.trim() ? $.model : $.evolve({ busy: true }).run(ChangeSettings.make({ change: { _tag: "Invite", email: $.model.invite.trim(), role: "member" } }).pipe(Command.match(completed("Invited", "invite")))),
		Changed: ($, { change }) => {
			if ($.model.busy || $.model.page !== "Settings" || !AsyncResult.isSuccess($.queries.settings)) return $.model
			if (change._tag === "Notify") {
				const allowed = new Set(groups.flatMap((group) => group.events.flatMap((e) => channels.filter((c) => !e.locked?.channels.includes(c.id)).map((c) => `${e.id}:${c.id}`))))
				if (!change.keys.length || !change.keys.every((key) => allowed.has(key))) return $.model
			} else if (change._tag !== "Digest" || !digestOptions.some((o) => o.value === change.digest) || !$.queries.settings.value.notify.some((k) => k.endsWith(":email"))) return $.model
			return $.evolve({ busy: true }).run(ChangeSettings.make({ change }).pipe(Command.match(completed("Settings saved"))))
		},
		Asked: ($, { pending }) => $.model.busy || $.model.confirm ? $.model : $.evolve({ confirm: pending }),
		Canceled: ($) => $.evolve({ confirm: null }),
		Confirmed: ($) => {
			const pending = $.model.confirm
			if (!pending || $.model.busy) return $.model
			const clear = $.evolve({ confirm: null })
			if (pending._tag === "Payments") {
				const failed = AsyncResult.getOrElse($.queries.overview, () => null)?.failed ?? []
				if (!pending.ids.length || pending.ids.some((id) => !failed.some((p) => p.id === id))) return clear.evolve({ feedback: "Payments changed. Review them again." })
				return clear.evolve({ busy: true }).run(RetryPayments.make({ ids: pending.ids }).pipe(Command.map((r) => Msg.Finished({ feedback: [`Recovered: ${r.recovered.length}`, ...r.failed.map((f) => f.reason)].join(" · ") }))))
			}
			const detail = AsyncResult.getOrElse($.queries.detail, () => null)
			if (!detail || detail.customer.id !== pending.id || pending.id !== $.model.account || (detail.customer.status === "cancelling") === pending.cancelled) return clear.evolve({ feedback: "Plan changed. Review it again." })
			return clear.evolve({ busy: true }).run(SetCancelled.make({ customer: pending.id, cancelled: pending.cancelled }).pipe(Command.match(completed("Plan updated"))))
		},
		Finished: ($, { feedback, clear }) => $.evolve({ feedback, busy: false, note: clear === "note" ? "" : $.model.note, invite: clear === "invite" ? "" : $.model.invite }),
		Failed: ($, { reason }) => $.evolve({ busy: false, feedback: reason }),
	},
})
export const services = Layer.mergeAll(GetOverview.layer, ListCustomers.layer, GetCustomer.layer, ListNotices.layer, GetSettings.layer, AddNote.layer, MarkRead.layer, RetryPayments.layer, ChangeSettings.layer, SetCancelled.layer).pipe(Layer.provideMerge(DashboardLive))

export const consoleRows = (q: Results, m: ConsoleModel) => {
	const rows: WorkspaceRow<typeof Msg.Type>[] = []
	const add = (id: string, label: string, message: typeof Msg.Type) => rows.push({ id, label, press: () => message })
	const note = (id: string, label: string) => rows.push({ id, label })
	const accounts = AsyncResult.getOrElse(q.customers, () => [])
	const title = `${company.name} · ${m.page}`
	if (m.busy) return { title, rows: [{ id: "busy", label: "Saving…" }] as typeof rows }
	if (m.confirm) {
		const request = m.confirm
		note("question", request._tag === "Payments" ? `Retry ${request.ids.length} failed payments?` : `${request.cancelled ? "Cancel" : "Keep"} the plan for ${accounts.find((c) => c.id === request.id)?.name ?? request.id}?`)
		add("cancel", "Cancel", Msg.Canceled())
		add("confirm", "Confirm", Msg.Confirmed())
		return { title, rows }
	}
	for (const page of Page.literals) if (m.account || (page !== "Billing" && page !== "Customer")) add(`page:${page}`, `${m.page === page ? "▸ " : ""}${page}`, Msg.Navigated({ page }))
	if (m.feedback) note("feedback", m.feedback)
	const ready = (r: Result<unknown>) => {
		if (AsyncResult.isSuccess(r)) return true
		if (AsyncResult.isFailure(r)) add("retry", "Could not load. Retry", Msg.Retried())
		else note("loading", "Loading…")
		return false
	}
	const account = (c: Customer) => add(`account:${c.id}`, `${c.name} · ${c.plan} · ${money(c.mrr)} · ${statusLabel[c.status]} · Health ${c.health}`, Msg.Opened({ id: c.id }))
	if (m.page === "Overview") {
		for (const days of [7, 30, 90]) add(`days:${days}`, `${m.days === days ? "✓ " : ""}Last ${days} days`, Msg.Range({ days }))
		const data = AsyncResult.getOrElse(q.overview, () => null)
		if (ready(q.overview) && data) {
			const latest = data.days.at(-1)
			note("metrics", `MRR ${money(latest?.mrr ?? 0)} · ${latest?.customers ?? 0} accounts · Churn ${percent(data.churn)} · Retention ${percent(data.retention)}`)
			for (const p of data.failed) note(`failed:${p.id}`, `${p.number} · ${p.name} · ${money(p.amount)}`)
			if (data.failed.length) add("retryPayments", "Retry failed payments", Msg.Asked({ pending: { _tag: "Payments", ids: data.failed.map((p) => p.id) } }))
			for (const c of accountRows(accounts, { query: "", risk: true, sort: "health" }).slice(0, 3)) account(c)
			for (const d of data.days) note(`day:${d.date}`, `${d.date} · ${money(d.mrr)}`)
		}
	} else if (m.page === "Customers" || m.page === "Search") {
		rows.push({ id: "search", label: "Search accounts", input: { value: m.query, change: (text) => Msg.Searched({ text }) } })
		add("sort", `Sort by ${m.sort}`, Msg.Sorted())
		add("risk", m.risk ? "Show all" : "At risk only", Msg.ToggledRisk())
		if (ready(q.customers)) {
			const result = accountRows(accounts, m)
			if (!result.length) note("empty", "No matching accounts")
			for (const c of result) account(c)
		}
	} else if (m.page === "Notifications") {
		if (ready(q.notices)) {
			const notices = AsyncResult.getOrElse(q.notices, () => [])
			if (!notices.length) note("empty", "No notifications")
			for (const n of notices) add(`notice:${n.id}`, `${n.read ? "○" : "●"} ${n.actor.name} ${n.action} ${n.target} · ${n.read ? "Mark unread" : "Mark read"}`, Msg.Marked({ id: n.id, read: !n.read }))
		}
	} else if (m.page === "Settings") {
		const settings = AsyncResult.getOrElse(q.settings, () => null)
		if (ready(q.settings) && settings) {
			const p = settings.profile
			note("profile", `${p.name} · ${p.title} · ${p.zone}`)
			for (const group of groups) for (const e of group.events) for (const channel of channels) {
				const key = `${e.id}:${channel.id}`
				const on = settings.notify.includes(key)
				const label = `${on ? "☑" : "☐"} ${e.label} · ${channel.label}`
				if (e.locked?.channels.includes(channel.id)) note(key, `${label} · ${e.locked.reason}`)
				else add(key, label, Msg.Changed({ change: { _tag: "Notify", keys: [key], on: !on } }))
			}
			if (settings.notify.some((k) => k.endsWith(":email"))) for (const o of digestOptions) add(`digest:${o.value}`, `${o.value === settings.digest ? "●" : "○"} ${o.label}`, Msg.Changed({ change: { _tag: "Digest", digest: o.value } }))
			for (const member of settings.members) note(`member:${member.id}`, `${member.name} · ${member.role}`)
			for (const i of settings.invitations) note(`invite:${i.id}`, `${i.email} · ${i.sent}`)
			rows.push({ id: "invite", label: "Email address", input: { value: m.invite, change: (text) => Msg.TypedInvite({ text }), submit: Msg.Invited } })
			if (m.invite.trim()) add("inviteMember", "Invite member", Msg.Invited())
		}
	} else {
		const detail = AsyncResult.getOrElse(q.detail, () => null)
		if (ready(q.detail) && detail && detail.customer.id === m.account) {
			const c = detail.customer
			note("customer", `${c.name} · ${c.domain} · ${c.plan} · ${c.seatsUsed}/${c.seats} seats · Health ${c.health}`)
			if (m.page === "Billing") {
				note("plan", `${money(detail.plan.amount)} ${detail.plan.period} · ${detail.plan.status}`)
				if (detail.card) note("card", `${detail.card.brand} · ${detail.card.last4} · ${detail.card.expires}`)
				add("planAction", c.status === "cancelling" ? "Keep plan" : "Cancel plan", Msg.Asked({ pending: { _tag: "Plan", id: c.id, cancelled: c.status !== "cancelling" } }))
				for (const i of detail.invoices) note(`invoice:${i.id}`, `${i.number} · ${i.date} · ${money(i.amount)} · ${i.status}`)
			} else {
				note("contact", `${c.contact.name} · ${c.contact.email} · ${statusLabel[c.status]}`)
				rows.push({ id: "note", label: "Account note", input: { value: m.note, change: (text) => Msg.TypedNote({ text }), submit: Msg.SavedNote } })
				if (m.note.trim()) add("save", "Save note", Msg.SavedNote())
				for (const n of detail.notes) note(`note:${n.id}`, `${n.author} · ${n.body}`)
				for (const a of detail.activity) note(`activity:${a.id}`, `${dateOf(a.at)} · ${a.text}`)
			}
		}
	}
	return { title, rows }
}
