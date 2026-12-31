import { Component } from "effect/ui"
import { DesktopRecords } from "../../src/templates/tables/desktop/App.ts"
import { workbenchServices } from "../../src/templates/tables/keyboard/Workbench.ts"
import { DesktopAccounts } from "../../src/templates/saas-dashboard/desktop/App.ts"
import { services } from "../../src/templates/saas-dashboard/keyboard/Console.ts"

// Keep the gallery's LayoutProvider and theme instead of mounting a second window root.
export const Tables = DesktopRecords.pipe(Component.provide(workbenchServices))
export const Dashboard = DesktopAccounts.pipe(Component.provide(services))
