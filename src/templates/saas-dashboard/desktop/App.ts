import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { Component } from "effect/ui"
import { ThemeProvider } from "../../../native/Theme.ts"
import { LayoutProvider } from "../../../native/Layout.ts"
import { DesktopWorkspaceRows } from "../../../native/desktop/WorkspaceRows.ts"
import { consoleRows, DashboardConsole, services } from "../keyboard/Console.ts"

export const DesktopAccounts = Native.component(DashboardConsole).make({
	view: (h, model) => {
		const { title, rows } = consoleRows(h.queries, model)
		return DesktopWorkspaceRows(h, title, rows)
	},
})
export const DashboardDesktop = Native.component({ name: "DashboardDesktop", model: Schema.Null, message: Schema.Never }).make({
	init: () => null, update: ($) => $.model,
	view: (h) => ThemeProvider(h, { view: () => LayoutProvider(h, { view: () => DesktopAccounts(h, {}) }) }),
}).pipe(Component.provide(services))
