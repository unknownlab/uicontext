import type * as Native from "@effect/ui-native/Native"
import { dashboardRows, type DashboardProps, type DashboardEvents } from "../blocks/Dashboard.core.ts"
import { WorkspaceRows } from "./WorkspaceRows.ts"

export * from "../blocks/Dashboard.core.ts"
export const Dashboard = <M>(h: Native.H<M>, props: DashboardProps, send: (event: DashboardEvents) => M) =>
	WorkspaceRows(h, props.title, dashboardRows(props, send))
