import type * as Native from "@effect/ui-native/Native"
import { agentRows, type AgentWorkspaceProps, type AgentWorkspaceEvents } from "../blocks/AgentWorkspace.core.ts"
import { WorkspaceRows } from "./WorkspaceRows.ts"

export * from "../blocks/AgentWorkspace.core.ts"
export const AgentWorkspace = <M>(h: Native.H<M>, props: AgentWorkspaceProps, text: string, edit: (text: string) => M, send: (event: typeof AgentWorkspaceEvents.Type) => M) =>
	WorkspaceRows(h, `${props.workspace} · ${props.title}`, agentRows(props, text, edit, send))
