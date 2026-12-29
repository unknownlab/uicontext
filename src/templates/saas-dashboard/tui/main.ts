import { OpenTuiHost } from "@effect/ui-opentui"
import { Effect } from "effect"
import { DashboardTerminal } from "./App.ts"

await Effect.runPromise(OpenTuiHost.run(DashboardTerminal, {}))
