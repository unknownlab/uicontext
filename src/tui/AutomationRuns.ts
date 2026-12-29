import { runRows, type AutomationRunsProps, type RunState, type RunIntent } from "../blocks/AutomationRuns.core.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export * from "../blocks/AutomationRuns.core.ts"
export const automationRunsItems = <M>(props: AutomationRunsProps, state: RunState, send: (intent: RunIntent) => M, columns: number) =>
	workspaceItems(`${props.workspace} · Workflow runs`, runRows(props, state, send), columns)
export const AutomationRuns = Contact
