import type * as Native from "@effect/ui-native/Native"
import { issueRows, type IssueWorkspaceProps, type IssueState, type IssueIntent } from "../blocks/IssueWorkspace.core.ts"
import { WorkspaceRows } from "./WorkspaceRows.ts"

export * from "../blocks/IssueWorkspace.core.ts"
export const IssueWorkspace = <M>(h: Native.H<M>, props: IssueWorkspaceProps, state: IssueState, send: (intent: IssueIntent) => M) =>
	WorkspaceRows(h, `${props.workspace} · Issues`, issueRows(props, state, send))
