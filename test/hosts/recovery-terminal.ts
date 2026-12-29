import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { Measure } from "../../src/tui/Measure.ts"
import { DraftList, draftItems } from "../../src/tui/DraftList.ts"
import { initialLinks, linkStep, RecordLinks, recordLinkItems, RecordLinksMessage, RecordLinksModel, type RecordLinksProps } from "../../src/tui/RecordLinks.ts"

const State = Schema.Struct({ nav: Focus, height: Schema.Int, links: RecordLinksModel, result: Schema.String })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Resize: { height: Schema.Int }, Open: { id: Schema.String }, Discard: { id: Schema.String }, Link: { msg: RecordLinksMessage } })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const drafts = draftItems<Message>({}, { label: "Drafts", drafts: Array.from({ length: 60 }, (_, i) => ({ id: String(i), heading: `Plan ${i}`, preview: `Note ${i}` })),
	onOpen: (id) => Msg.Open({ id }), onDiscard: (id) => Msg.Discard({ id }) })
const props: RecordLinksProps = { id: "record", can: ["attach"], links: [] }
const links = (model: typeof State.Type) => recordLinkItems<Message>({}, props, model.links, (msg) => Msg.Link({ msg }))
const Pane = OpenTui.component({ name: "RecoveryPane", message: Msg, model: State }).make({
	init: () => ({ nav: point(start("drafts"), "drafts", "open:0"), height: 7, links: initialLinks(), result: "" }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }),
		Resize: ($, { height }) => $.evolve({ height }),
		Discard: ($, { id }) => $.evolve({ result: `discard:${id}` }),
		Open: ($, { id }) => $.evolve({ result: `open:${id}`, nav: point(start("links"), "links", "add") }),
		Link: ($, { msg }) => {
			const { model, event } = linkStep(props, $.model.links, msg)
			const nav = msg._tag === "ClickedAdd" ? point($.model.nav, "links", "address", true) : $.model.nav
			return $.evolve({ links: model, nav, result: event?._tag === "RequestedAttach" ? event.url : $.model.result })
		},
	},
	subscriptions: ({ model }) => [actionKeys([{ id: model.nav.block, x: 0, y: 0, items: model.nav.block === "drafts" ? drafts.items : links(model).items }], model.nav, move)],
	view: (h, model) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(Msg.Resize))).children(
		model.nav.block === "drafts" ? DraftList(h, cursor("drafts", model.nav, move), drafts, model.height)
			: RecordLinks(h, cursor("links", model.nav, move), links(model), model.height)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 52, height: 7 })
	yield* app.render
	yield* app.settle
	assert.match(app.captureFrame(), /Plan 0/u)
	yield* app.click(35, 1)
	assert.equal(app.root.model()?.result, "discard:0")
	for (let i = 0; i < 10; i++) yield* app.pressArrow("down")
	yield* app.resize(30, 4)
	assert.match(app.captureFrame(), /Note 10/u)
	yield* app.pressEnter
	assert.equal(app.root.model()?.result, "open:10")
	yield* app.resize(48, 10)
	yield* app.pressEnter
	yield* app.typeText("code")
	yield* app.pressEnter
	assert.equal(app.root.model()?.links.invalid, true)
	yield* app.resize(32, 6)
	assert.equal(app.root.model()?.links.url, "code")
	yield* app.typeText(".example/pr")
	yield* app.pressEnter
	assert.equal(app.root.model()?.result, "https://code.example/pr")
	console.log("PASS OpenTUI recovery and link editing")
}).pipe(Effect.scoped, Effect.runPromise)
