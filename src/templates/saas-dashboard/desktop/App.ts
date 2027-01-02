import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component } from "effect/ui"
import { initials } from "../../../domain/Format.ts"
import { themeOf, ThemeProvider } from "../../../native/Theme.ts"
import { LayoutProvider, WithLayout } from "../../../native/Layout.ts"
import { DesktopBadge } from "../../../native/desktop/Badge.ts"
import { DesktopButton } from "../../../native/desktop/Button.ts"
import { DesktopMetric } from "../../../native/desktop/DashboardGrid.ts"
import { DesktopField } from "../../../native/desktop/TextField.ts"
import { DesktopTable } from "../../../native/desktop/Table.ts"
import { company, retentionTrend, statusLabel, type Customer } from "../domain/Dashboard.ts"
import { accountRows, ConsoleMessage as Msg, consoleRows, DashboardConsole, services } from "../keyboard/Console.ts"
import { money, percent, perMonth } from "../components/format.ts"

export const DesktopAccounts = Native.component(DashboardConsole).make({
	view: (h, m) => {
		const t = themeOf(h)
		const { rows } = consoleRows(h.queries, m)
		const accounts = AsyncResult.getOrElse(h.queries.customers, () => [])
		const overview = AsyncResult.getOrElse(h.queries.overview, () => null)
		const current = accounts.find((c) => c.id === m.account)
		const overviewPage = m.page === "Overview"
		const directory = m.page === "Customers" || m.page === "Search"
		const muted = { ...t.type.meta, color: t.color.muted }
		const title = { ...t.type.cardTitle, color: t.color.fg }
		const line = { borderBottomWidth: t.stroke.hairline, borderColor: t.color.line }
		const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: t.space.sm } as const
		const card = { padding: t.space.lg, borderRadius: t.corner.control, backgroundColor: t.color.panel, borderWidth: t.stroke.hairline, borderColor: t.color.line, gap: t.space.sm }
		const nav = (page: typeof m.page) => DesktopButton(h, { label: page, emphasis: m.page === page ? "soft" : "ghost", onPress: Msg.Navigated({ page }) },
			{ selected: m.page === page }).key(page).style({ justifyContent: "flex-start" })
		const account = (c: Customer) => DesktopButton(h, { label: c.name, emphasis: current?.id === c.id ? "soft" : "ghost", onPress: Msg.Opened({ id: c.id }) })
			.style({ justifyContent: "flex-start", paddingHorizontal: 0 })
		const table = (customers: readonly Customer[]) => DesktopTable(h, {
			label: "Accounts", rows: customers, rowKey: (c) => c.id, empty: "No matching accounts", columns: [
				{ key: "name", heading: "Customer", rowHeader: true, width: 218, cell: account },
				{ key: "plan", heading: "Plan", width: 120, cell: (c) => c.plan },
				{ key: "mrr", heading: "MRR", numeric: true, cell: (c) => money(c.mrr) },
				{ key: "status", heading: "Status", width: 140, cell: (c) => DesktopBadge(h, { label: statusLabel[c.status], dot: true, pill: true,
					tone: c.status === "active" ? "success" : c.status === "trial" ? "info" : "warning" }) },
				{ key: "health", heading: "Health", numeric: true, cell: (c) => c.health },
				{ key: "contact", heading: "Contact", width: 235, cell: (c) => c.contact.email },
			],
		})
		const timeline = overview?.days ?? []
		const last = timeline.at(-1)
		const prior = overview?.previous.at(-1)
		const metrics = overview && last && [
			{ label: "Monthly recurring revenue", value: money(last.mrr), values: timeline.map((d) => d.mrr), comparison: money(prior?.mrr ?? 0) },
			{ label: "Paying accounts", value: String(last.customers), values: timeline.map((d) => d.customers), comparison: String(prior?.customers ?? 0) },
			{ label: "Monthly revenue churn", value: percent(overview.churn), values: timeline.map((d) => d.mrr ? d.churnedMrr / d.mrr * 30 : 0), comparison: percent(overview.churnBefore) },
			{ label: "Net revenue retention", value: percent(overview.retention), values: retentionTrend(timeline).map((v) => v ?? 0), comparison: percent(overview.retentionBefore) },
		]
		const blocked = !!m.confirm || m.busy
		const actions = rows.filter(({ id }) => !id.startsWith("page:") && id !== "feedback" && (blocked ||
			(overviewPage ? ["loading", "retry", "retryPayments"].includes(id) || id.startsWith("failed:") : !directory || !id.startsWith("account:") && id !== "empty")))
		const render = ({ id, label, press, input }: typeof rows[number]) => h.view.key(id).children(
			input ? DesktopField(h, { id, label, placeholder: label, value: input.value, onChange: input.change, onSubmit: input.submit?.() }) :
			press ? DesktopButton(h, { label, onPress: press(), tone: ["save", "confirm", "inviteMember"].includes(id) ? "primary" : "neutral" })
				.style({ alignSelf: "flex-start", maxWidth: "100%" }) :
			h.text.prop("selectable", true).style({ ...t.type.body, color: t.color.fg, paddingVertical: t.space.sm }).children(label))
		return WithLayout(h, { view: ({ width }) => {
			const wide = width >= 940
			const side = overviewPage && wide && !blocked
			const navigation = [nav("Overview"), nav("Customers"), nav("Search"), nav("Notifications"), nav("Settings")]
			return h.view.style({ flex: 1, flexDirection: "row", backgroundColor: t.color.app }).children(
				wide && !blocked && h.scroll.style({ width: 154, flexGrow: 0, borderRightWidth: t.stroke.hairline, borderColor: t.color.line })
					.contentContainerStyle({ padding: t.space.sm, gap: t.space.xs }).children(
						h.text.style({ ...title, padding: t.space.sm }).children(company.name), navigation),
				side && h.view.style({ width: 232, backgroundColor: t.color.panel, borderRightWidth: t.stroke.hairline, borderColor: t.color.line }).children(
					h.text.style({ ...title, padding: t.space.md }).children(`All customers · ${accounts.length}`),
					h.scroll.style({ flex: 1 }).children(accountRows(accounts, { query: "", risk: false, sort: "mrr" }).map((c) =>
						h.view.key(c.id).style({ ...row, flexWrap: "nowrap", paddingHorizontal: t.space.md, paddingBottom: t.space.md }).children(
							DesktopBadge(h, { label: initials(c.name), tone: c.health < 50 ? "warning" : "info", pill: true }),
							h.view.style({ flex: 1 }).children(account(c), h.text.style(muted).children(`${c.plan} · ${perMonth(c.mrr)}`)))))),
				h.view.style({ flex: 1, minWidth: 0, backgroundColor: t.color.panel }).children(
					!blocked && h.view.style({ ...row, ...line, padding: t.space.sm }).children(!wide ? navigation : h.text.style(muted).children(`${company.name}   /`),
						wide && h.text.style(title).children(m.page), current && [nav("Customer"), nav("Billing")]),
					h.scroll.key(blocked ? "pending" : m.page).style({ flex: 1 }).keyboardShouldPersistTaps("handled")
						.contentContainerStyle({ padding: t.space.lg, gap: t.space.md }).children(
							h.text.prop("role", "heading").style({ ...t.type.pageTitle, color: t.color.fg }).children(m.confirm ? "Review change" :
								m.page === "Customer" ? current?.name ?? m.page : overviewPage ? "Business overview" : m.page),
							!!m.feedback && h.text.prop("role", "status").style(title).children(m.feedback),
							!blocked && overviewPage && h.view.style(row).children([7, 30, 90].map((days) => DesktopButton(h, { label: `Last ${days} days`,
								emphasis: m.days === days ? "soft" : "ghost", onPress: Msg.Range({ days }) }, { selected: m.days === days }).key(String(days)))),
							!blocked && overviewPage && metrics && [
								h.text.style(muted).children(`${timeline[0]?.date}  –  ${last?.date}`),
								...[metrics.slice(0, 2), metrics.slice(2)].map((pair, i) => h.view.key(`pair:${i}`).style({ ...row, gap: t.space.md, alignItems: "stretch" })
									.children(pair.map((metric) => DesktopMetric(h, { ...metric, comparison: `Previous period: ${metric.comparison}` })))),
							],
							actions.length > 0 && h.view.style(card).children(!blocked && overviewPage && !!overview?.failed.length && h.text.style(title).children("Failed payments"),
								directory && !blocked ? h.view.style(row).children(actions.map((action) => action.input ? h.view.key(action.id).style({ flexGrow: 1, flexBasis: 185 }).children(render(action)) : render(action))) : actions.map(render)),
							!blocked && directory && AsyncResult.isSuccess(h.queries.customers) && table(accountRows(accounts, m)),
							!blocked && overviewPage && !side && !!accounts.length && [h.text.style(title).children("Top customers"), table(accountRows(accounts, { query: "", risk: false, sort: "mrr" }).slice(0, 5))],
							!blocked && overviewPage && !!timeline.length && [h.text.style(title).children("Revenue by day"), ...timeline.map((d) => h.view.key(d.date).style({ ...row, ...line, justifyContent: "space-between", paddingBottom: t.space.sm })
								.children(h.text.style(muted).children(d.date), h.text.style(title).children(money(d.mrr))))],
						),
				),
			)
		} })
	},
})
export const DashboardDesktop = Native.component({ name: "DashboardDesktop", model: Schema.Null, message: Schema.Never }).make({
	init: () => null, update: ($) => $.model,
	view: (h) => ThemeProvider(h, { view: () => LayoutProvider(h, { view: () => DesktopAccounts(h, {}) }) }),
}).pipe(Component.provide(services))
