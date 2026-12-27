import "../../../native/polyfills.ts"
import * as AppState from "@effect/ui-native/kit/AppState"
import * as NativeApp from "@effect/ui-native/NativeApp"
import * as NativeRouter from "@effect/ui-native/NativeRouter"
import { RouterStack } from "effect/ui"
import { Layer } from "effect"
import { ShopRoute } from "../routes.ts"
import { ShopNative } from "./App.ts"

NativeApp.register(
	NativeApp.mount(ShopNative, RouterStack.props(ShopRoute)).pipe(
		Layer.provide(Layer.merge(NativeRouter.layer({ routes: ShopRoute, prefixes: ["quillmoor://"] }), AppState.layerVisibility)),
	),
)
