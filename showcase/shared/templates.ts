import * as Native from "@effect/ui-native/Native"
import * as BackHandler from "@effect/ui-native/kit/BackHandler"
import * as AppState from "@effect/ui-native/kit/AppState"
import { Effect, Layer, Schema } from "effect"
import { Command, Component, Router, RouterStack, UiSchema, type View } from "effect/ui"
import { LayoutProvider } from "../../src/native/Layout.ts"
import { TablesNative } from "../../src/templates/tables/native/App.ts"
import { TablesRoute } from "../../src/templates/tables/routes.ts"
import { DashboardNative } from "../../src/templates/saas-dashboard/native/App.ts"
import { DashboardRoute } from "../../src/templates/saas-dashboard/routes.ts"
import { TeamChatNative } from "../../src/templates/team-chat/native/App.ts"
import { TeamChatRoute } from "../../src/templates/team-chat/routes.ts"
import { IssueTrackerNative } from "../../src/templates/issue-tracker/native/App.ts"
import { IssueTrackerRoute } from "../../src/templates/issue-tracker/routes.ts"
import { ShopNative } from "../../src/templates/shop/native/App.ts"
import { catalogRoute, ShopRoute } from "../../src/templates/shop/routes.ts"
import { AiChatNative } from "../../src/templates/ai-chat/native/App.ts"
import { AiChatRoute } from "../../src/templates/ai-chat/routes.ts"

// A fresh in-memory history per mount. No global deep-link listener or OS exit.
const Events = UiSchema.TaggedEnum({ Close: {} })
const Action = UiSchema.TaggedEnum({ Back: {}, Popped: {}, Leave: {} })
class Pop extends Command.Service<Pop>()("Showcase.Pop", { args: {}, success: Schema.Boolean }) {
	static readonly layer = this.toLayer(Effect.map(Router.Router, (router) => () => router.location().index > 0 ? Effect.as(router.back, true) : Effect.succeed(false)))
}
const root = <A>(route: A) => ({ stack: [{ id: 0, index: 0, route }] as const })
function screen(name: string, routes: RouterStack.Options["routes"], view: (h: Native.H<typeof Action.Type>) => View.Content<typeof Action.Type, Router.Services>) {
	return Native.component({ name, message: Action, model: Schema.Null, events: Events }).make({
		init: () => null,
		update: { Back: ($) => $.run(Pop.make({}).pipe(Command.map((popped) => popped ? Action.Popped() : Action.Leave()))), Popped: ($) => $.model, Leave: ($) => $.emit(Events.Close()) },
		subscriptions: () => [BackHandler.onPress(Action.Back())],
		view: (h) => LayoutProvider(h, { view: () => view(h) }),
	}).pipe(Component.provide(Layer.merge(Pop.layer, AppState.layerVisibility).pipe(Layer.provideMerge(RouterStack.layer({ routes })))))
}
export const templates = {
	tables: screen("ShowcaseTables", TablesRoute, (h) => TablesNative(h, { props: root(TablesRoute.Home()) })),
	"saas-dashboard": screen("ShowcaseDashboard", DashboardRoute, (h) => DashboardNative(h, { props: root(DashboardRoute.Overview()) })),
	"team-chat": screen("ShowcaseChat", TeamChatRoute, (h) => TeamChatNative(h, { props: root(TeamChatRoute.Home()) })),
	"issue-tracker": screen("ShowcaseIssues", IssueTrackerRoute, (h) => IssueTrackerNative(h, { props: root(IssueTrackerRoute.Issues()) })),
	shop: screen("ShowcaseShop", ShopRoute, (h) => ShopNative(h, { props: root(catalogRoute()) })),
	"ai-chat": screen("ShowcaseAssistant", AiChatRoute, (h) => AiChatNative(h, { props: root(AiChatRoute.Home()) })),
}
