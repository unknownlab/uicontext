import type * as Native from "@effect/ui-native/Native"
import { runRows, type AutomationRunsProps, type RunState, type RunIntent } from "../blocks/AutomationRuns.core.ts"
import { WorkspaceRows } from "./WorkspaceRows.ts"

export * from "../blocks/AutomationRuns.core.ts"
export const AutomationRuns = <M>(h: Native.H<M>, props: AutomationRunsProps, state: RunState, send: (intent: RunIntent) => M) =>
	WorkspaceRows(h, `${props.workspace} · Workflow runs`, runRows(props, state, send))
