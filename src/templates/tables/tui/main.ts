import { OpenTuiHost } from "@effect/ui-opentui"
import { Effect } from "effect"
import { TablesTerminal } from "./App.ts"

await Effect.runPromise(OpenTuiHost.run(TablesTerminal, {}))
