import "../../../native/polyfills.ts"
import * as NativeApp from "@effect/ui-native/NativeApp"
import { TablesDesktop } from "./App.ts"

NativeApp.register(NativeApp.mount(TablesDesktop, {}))
