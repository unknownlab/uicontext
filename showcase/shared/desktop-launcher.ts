import * as NativeApp from "@effect/ui-native/NativeApp"
import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { addDays } from "../../src/dates/DateMath.ts"
import { formatValue, readValue } from "../../src/domain/RecordQuery.ts"
import { LayoutProvider, WithLayout } from "../../src/native/Layout.ts"
import { themeOf, themeSource, ThemeProvider } from "../../src/native/Theme.ts"
import { DesktopBadge } from "../../src/native/desktop/Badge.ts"
import { DesktopButton } from "../../src/native/desktop/Button.ts"
import { DesktopMetric } from "../../src/native/desktop/DashboardGrid.ts"
import { companiesSeed, companyFields } from "../../src/templates/tables/services/seed.ts"
import { overviewOf, sampleCustomers } from "../../src/templates/saas-dashboard/services/seed.ts"
import { localDate, money } from "../../src/templates/saas-dashboard/components/format.ts"
import { sampleNow } from "../../src/templates/shared/clock.ts"
import { Tables, Dashboard } from "./desktop-templates.ts"
import type { gallery } from "./gallery.ts"

const Page = Schema.Literals(["Apps", "Database", "SaaS dashboard", "Components"])
const Msg = UiSchema.TaggedEnum({ Visit: { page: Page }, Theme: {}, Expand: {}, Hover: { page: Schema.NullOr(Page) } })
const apps = ["Database", "SaaS dashboard"] as const
const paying = sampleCustomers.filter((c) => c.status !== "trial")
const end = localDate(sampleNow)
const sample = overviewOf({ start: addDays(end, -29), end }, end, paying.reduce((sum, c) => sum + c.mrr, 0), paying.length)
const stage = companyFields.find((f) => f.key === "stage")!
const owner = companyFields.find((f) => f.key === "owner")!

export function registerDesktop(components: ReturnType<typeof gallery>) {
	NativeApp.register(NativeApp.mount(launcher(components), {}))
}

const ThemeEvent = UiSchema.TaggedEnum({ Changed: {} })
export const launcher = (Components: ReturnType<typeof gallery>) => {
	const Shell = workspace(Components)
	return Native.component({ name: "ShowcaseDesktop", message: ThemeEvent, model: Schema.Boolean }).make({
		init: () => false,
		update: ($) => !$.model,
		view: (h, dark) => LayoutProvider(h, { view: () => ThemeProvider(h, { props: { scheme: dark ? "dark" : "light" },
			view: () => Shell(h, { onEmit: () => ThemeEvent.Changed() }) }) }),
	})
}

const workspace = (Components: ReturnType<typeof gallery>) => Native.component({
	name: "ShowcaseWorkspace", message: Msg, events: ThemeEvent, reads: { theme: themeSource },
	model: Schema.Struct({ page: Page, visited: Schema.Array(Page), expanded: Schema.Boolean, hover: Schema.NullOr(Page) }),
}).make({
	init: () => ({ page: "Apps" as const, visited: [], expanded: false, hover: null }),
	update: {
		Visit: ($, { page }) => $.evolve({ page, expanded: false, hover: null, visited: $.model.visited.includes(page) ? $.model.visited : [...$.model.visited, page] }),
		Theme: ($) => $.emit(ThemeEvent.Changed()),
		Expand: ($) => $.evolve({ expanded: !$.model.expanded }),
		Hover: ($, { page }) => $.evolve({ hover: page }),
	},
	view: (h, m) => {
		const t = themeOf(h)
		const dark = t.scheme === "dark"
		const row = { flexDirection: "row", alignItems: "center", gap: t.space.sm } as const
		const muted = { ...t.type.meta, color: t.color.muted }
		const title = { ...t.type.cardTitle, color: t.color.fg }
		const line = { borderBottomWidth: t.stroke.hairline, borderColor: t.color.line }
		const icon = (page: typeof Page.Type) => h.text.style({ ...t.type.control, color: t.color.fg }).children(
			page === "Database" ? "▤" : page === "SaaS dashboard" ? "◫" : page === "Components" ? "◇" : "▦")
		const tab = (page: typeof Page.Type) => DesktopButton(h, { label: page, testID: `nav-${page}`, accessibilityLabel: page, icon: icon(page), emphasis: m.page === page ? "soft" : "ghost",
			onPress: Msg.Visit({ page }), hovered: m.hover === page, onHover: (over) => Msg.Hover({ page: over ? page : null }) }, { selected: m.page === page }).key(page)
		const home = () => WithLayout(h, { view: ({ width }) => {
			const narrow = width < 820
			const showOwner = width > 1040 || (narrow && width > 500)
			const preview = (page: typeof apps[number]) => {
				const database = page === "Database"
				return Pressable(h, { onPress: Msg.Visit({ page }) }).key(page).prop("role", "button").prop("focusable", true)
					.prop("accessibilityLabel", `Open ${page}`).on("pointerEnter", Msg.Hover({ page })).on("pointerLeave", Msg.Hover({ page: null }))
					.style({ flex: narrow ? undefined : 1, minWidth: 0, borderRadius: t.corner.card, cursor: "pointer", backgroundColor: t.color.panel,
						borderWidth: t.stroke.hairline, borderColor: m.hover === page ? t.color.fg : t.color.line, overflow: "hidden" }).children(
						h.view.style({ ...row, padding: t.space.lg, ...line }).children(icon(page), h.text.style(title).children(page), h.view.style({ flex: 1 }),
							h.text.style({ ...t.type.control, color: t.color.fg }).children("Open ↗")),
						h.view.prop("importantForAccessibility", "no-hide-descendants").style({ backgroundColor: t.color.app, padding: t.space.md }).children(
							h.view.style({ backgroundColor: t.color.panel, borderRadius: t.corner.control, overflow: "hidden", borderColor: t.color.line, borderWidth: t.stroke.hairline, height: 236 }).children(
								h.view.style({ ...row, ...line, padding: t.space.md }).children(DesktopBadge(h, { label: database ? "F" : "T", emphasis: "solid" }),
									h.text.style({ ...t.type.control, color: t.color.fg }).children(database ? "Fieldnotes" : "Tallyhawk"),
									h.text.style(muted).children(database ? "/   All companies" : "/   Overview")),
								database ? companiesSeed.slice(0, 5).map((r) => h.view.key(r.id).style({ ...row, ...line, flex: 1, paddingHorizontal: t.space.md }).children(
									h.text.prop("numberOfLines", 1).style({ ...t.type.control, color: t.color.fg, flex: 1 }).children(r.title),
									h.view.style({ width: 100 }).children(DesktopBadge(h, { label: formatValue(stage, readValue(r, stage.key)), dot: true, pill: true,
										tone: r.values.stage === "won" ? "success" : r.values.stage === "negotiation" ? "warning" : "info" })),
									showOwner && h.text.prop("numberOfLines", 1).style({ ...muted, width: 104 }).children(formatValue(owner, readValue(r, owner.key))))) :
									h.view.style({ padding: t.space.md, gap: t.space.md }).children(h.text.style(muted).children("Last 30 days"),
										h.view.style(row).children(
											DesktopMetric(h, { label: "Revenue", value: money(sample.days.at(-1)?.mrr ?? 0), values: sample.days.map((d) => d.mrr), comparison: "", density: "compact" }),
											DesktopMetric(h, { label: "Accounts", value: String(paying.length), values: sample.days.map((d) => d.customers), comparison: "", density: "compact" }))),
							)),
						h.text.style({ ...t.type.body, color: t.color.muted, padding: t.space.lg }).children(database ? "Linked tables, a sales pipeline and editable records." : "Revenue trends, customer accounts and billing."),
					)
			}
			return h.scroll.style({ flex: 1 }).contentContainerStyle({ padding: narrow ? t.space.lg : t.space.xxl, alignItems: "center" }).children(
				h.view.style({ width: "100%", maxWidth: 1240, gap: t.space.xl, paddingVertical: narrow ? t.space.lg : t.space.xxl }).children(
					h.text.prop("role", "heading").style({ ...t.type.display, color: t.color.fg }).children("Explore the apps"),
					h.text.style({ ...t.type.body, color: t.color.muted }).children("Open a workspace and try it with sample data. Your changes stay in this session."),
					h.view.style({ flexDirection: narrow ? "column" : "row", gap: t.space.lg }).children(apps.map(preview)),
				))
		} })
		// Keep the app roots at stable positions. Never mount a second editor for an expanded view.
		return h.view.style({ flex: 1, backgroundColor: t.color.panel }).children(
			h.view.style({ ...row, ...line, flexWrap: "wrap", paddingHorizontal: t.space.md, paddingVertical: t.space.sm }).children(
				!m.expanded && [h.text.style(title).children("UiContext"), tab("Apps"), ...apps.map(tab), tab("Components")],
				m.expanded && h.text.style(muted).children(m.page), h.view.style({ flex: 1 }),
				!m.expanded && DesktopButton(h, { label: dark ? "Light theme" : "Dark theme", emphasis: "ghost", onPress: Msg.Theme() }),
				m.page !== "Apps" && m.page !== "Components" && DesktopButton(h, { label: m.expanded ? "Show navigation" : "Expand", onPress: Msg.Expand() })),
			m.page === "Apps" && home(),
			apps.map((page) => m.visited.includes(page) && h.view.key(page).prop("pointerEvents", m.page === page ? "auto" : "none")
				.prop("importantForAccessibility", m.page === page ? "auto" : "no-hide-descendants").style({ display: m.page === page ? "flex" : "none", flex: 1 })
				.children(page === "Database" ? Tables(h, {}) : Dashboard(h, {}))),
			m.page === "Components" && Components(h, { props: { embeddedDark: dark } }),
		)
	},
})
