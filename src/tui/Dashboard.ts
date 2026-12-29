import { dashboardRows, type DashboardProps, type DashboardEvents } from "../blocks/Dashboard.core.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export * from "../blocks/Dashboard.core.ts"
export const dashboardItems = <M>(props: DashboardProps, send: (event: DashboardEvents) => M, columns: number) =>
	workspaceItems(props.title, dashboardRows(props, send), columns)
export const Dashboard = Contact
