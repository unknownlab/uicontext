import { expect, it } from "vitest"
import { issueState, issueStep, issuesOf } from "../../src/blocks/IssueWorkspace.core.ts"
import { runStep, runRows, type AutomationRunsProps } from "../../src/blocks/AutomationRuns.core.ts"
import { agentRows, type AgentWorkspaceProps } from "../../src/blocks/AgentWorkspace.core.ts"
import { dashboardRows } from "../../src/blocks/Dashboard.core.ts"
import { notificationSettingsItems } from "../../src/tui/NotificationSettings.ts"
import { assistantPanelItems } from "../../src/tui/AssistantPanel.ts"
import { blockKeyboard, blockNative } from "../../scripts/hosts.ts"
import { readFileSync } from "node:fs"

it("does not route an old issue action to the fallback selection after filtering", () => {
	const props = { workspace: "Bugs", fields: [], issues: ["a", "b"].map((id) => ({ id, title: id, values: {} })), actions: [{ id: "close", label: "Close" }] }
	const state = issueStep(props, issueState(), { type: "query", value: "b" }, "test").state
	expect(issuesOf(props, state).selected?.id).toBe("b")
	expect(issueStep(props, state, { type: "action", id: "a", action: "close" }, "test")).toEqual({ state })
	expect(issueStep(props, state, { type: "action", id: "b", action: "close" }, "test")).toMatchObject({ event: { items: ["b"] } })
})
it("rechecks replay permission and the original run on confirmation", () => {
	const props: AutomationRunsProps = { workspace: "Ops", runs: [{ id: "x", title: "Import", status: "failed", startedAt: "2026-03-01T04:00:00Z", can: ["replay"] }], timeZone: "UTC", steps: { x: [{ id: "step", title: "Read", status: "failed", output: "No file" }] } }
	const initial = { status: "", selected: null }
	expect(runRows(props, initial, (i) => i).some((r) => r.label.includes("No file"))).toBe(true)
	const confirm = { type: "confirm", id: "x", action: "failed" } as const
	expect(runStep(props, initial, confirm).event).toBeUndefined()
	const asked = runStep(props, initial, { ...confirm, type: "request" }).state
	expect(runStep({ ...props, runs: props.runs.map((r) => ({ ...r, can: [] })) }, asked, confirm).event).toBeUndefined()
	expect(runStep(props, asked, confirm).event).toMatchObject({ _tag: "RequestedReplay", ids: ["x"], from: "failed" })
})
const agent = { id: "agent", name: "Agent", kind: "agent" as const }
it("binds approvals to the displayed digest and disables answers in flight", () => {
	const props: AgentWorkspaceProps = { workspace: "Team", title: "Agent", messages: [], me: "me", busy: true, approval: { id: "review", actor: agent, title: "Review", fields: [], choices: [{ id: "yes", label: "Approve" }], digest: "version-1", can: ["answer"], state: { _tag: "Pending" } } }
	const rows = (props: AgentWorkspaceProps) => agentRows(props, "Next", () => "edit", (e) => JSON.stringify(e))
	expect(rows(props).find((r) => r.label === "Approve")?.press?.()).toContain("version-1")
	expect(rows(props).find((r) => r.id === "send")?.press?.()).toContain('"queued":true')
	if (props.approval) expect(rows({ ...props, approval: { ...props.approval, outcome: { _tag: "Pending", request: "review" } } }).some((r) => r.label === "Approve")).toBe(false)
})
it("preserves a zero reading and keeps null readings out of drill-down", () => {
	const rows = dashboardRows({ title: "MRR", range: "year", status: "refreshing", kpis: [], plans: [], tickets: [], revenue: [{ id: "s", label: "Sales", points: [{ x: "Jan", y: 0 }, { x: "Feb", y: null }] }] }, (e) => e)
	expect(rows.find((r) => r.label.includes("Jan"))?.press?.()).toMatchObject({ x: "Jan" })
	expect(rows.find((r) => r.label.includes("Feb"))?.press).toBeUndefined()
})
it("keeps locked notification channels and unpermitted assistant actions unavailable", () => {
	const settings = notificationSettingsItems({ channels: [{ id: "app", label: "App" }], on: ["post:app"], groups: [{ title: "Posts", events: [{ id: "post", label: "Post", locked: { channels: ["app"], reason: "Required" } }] }], digest: "never", digestOptions: [] }, (m) => m, 60)
	expect(settings.items.find((i) => i.id === "all:app")?.disabled).toBe(true)
	expect(settings.items.find((i) => i.id === "cell:post:app")?.disabled).toBe(true)
	const panel = assistantPanelItems({ agent, messages: [], mode: "ask", can: [], changes: [{ id: "a", title: "Rename", status: "proposed", target: { id: "page", label: "Page" }, change: { _tag: "Diff", before: "A", after: "B" } }] }, { nonce: "test", sequence: 0, requests: [] }, "", () => "edit", (m) => m._tag, 64)
	expect(panel.items.some((i) => i.id.startsWith("accept:"))).toBe(false)
})
it("installs each workspace from the matching host entry without a browser renderer", () => {
	const registry: { items: { name: string; files: { path: string }[] }[] } = JSON.parse(readFileSync("registry.json", "utf8"))
	for (const [name, hosts] of Object.entries(blockKeyboard)) {
		expect(blockNative[name]).toBeDefined()
		for (const [host, path] of Object.entries(hosts)) {
			const paths = registry.items.find((i) => i.name === `${name}-${host}`)?.files.map((f) => f.path) ?? []
			expect(paths).toContain(path)
			expect(paths.some((p) => p.startsWith(host === "desktop" ? "src/tui/" : "src/native/"))).toBe(false)
		}
	}
})
