import { issueRows, type IssueWorkspaceProps, type IssueState, type IssueIntent } from "../blocks/IssueWorkspace.core.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export * from "../blocks/IssueWorkspace.core.ts"
export const issueWorkspaceItems = <M>(props: IssueWorkspaceProps, state: IssueState, send: (intent: IssueIntent) => M, columns: number) =>
	workspaceItems(`${props.workspace} · Issues`, issueRows(props, state, send), columns)
export const IssueWorkspace = Contact
