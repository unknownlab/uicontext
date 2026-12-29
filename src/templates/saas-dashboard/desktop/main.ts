import "../../../native/polyfills.ts"
import * as NativeApp from "@effect/ui-native/NativeApp"
import { DashboardDesktop } from "./App.ts"

NativeApp.register(NativeApp.mount(DashboardDesktop, {}))
