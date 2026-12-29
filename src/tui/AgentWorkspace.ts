import { agentRows, type AgentWorkspaceProps, type AgentWorkspaceEvents } from "../blocks/AgentWorkspace.core.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export * from "../blocks/AgentWorkspace.core.ts"
export const agentWorkspaceItems = <M>(props: AgentWorkspaceProps, text: string, edit: (text: string) => M, send: (event: typeof AgentWorkspaceEvents.Type) => M, columns: number) =>
	workspaceItems(`${props.workspace} · ${props.title}`, agentRows(props, text, edit, send), columns)
export const AgentWorkspace = Contact
