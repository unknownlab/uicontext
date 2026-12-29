import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { Measure } from "../../src/tui/Measure.ts"
import { createStep, initialCreate, InlineCreate, inlineCreateItems, InlineCreateMessage, InlineCreateModel, type InlineCreateProps } from "../../src/tui/InlineCreate.ts"
import { SimilarList, similarItems } from "../../src/tui/SimilarList.ts"
import { initialTriage, TriageActions, TriageActionsMessage, TriageActionsModel, triageItems, triageStep } from "../../src/tui/TriageActions.ts"

const State = Schema.Struct({ nav: Focus, height: Schema.Int, add: InlineCreateModel, decide: TriageActionsModel, result: Schema.String })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Resize: { height: Schema.Int }, Add: { msg: InlineCreateMessage },
	Decide: { msg: TriageActionsMessage }, Mark: { id: Schema.String }, Open: { id: Schema.String } })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const props: InlineCreateProps = { id: "P", label: "New task", fields: [{ key: "status", label: "Stage", kind: "select",
	options: [{ value: "draft", label: "Draft" }, { value: "active", label: "Active" }] }] }
const create = (model: typeof State.Type) => inlineCreateItems<Message>({}, props, model.add, (msg) => Msg.Add({ msg }))
const matches = similarItems<Message>({}, { items: [{ id: "old", title: "Sync", key: "X-7", score: 0.96, closed: true }],
	onOpen: (id) => Msg.Open({ id }), onMark: (id) => Msg.Mark({ id }) })
const compare = { subject: "Sync fails", open: "duplicate", duplicateOf: { id: "old", subject: "X-7 Sync" } } as const
const choices = (model: typeof State.Type) => triageItems<Message>({}, compare, model.decide, (msg) => Msg.Decide({ msg }))
const panel = (model: typeof State.Type) => model.nav.block === "add" ? create(model) : model.nav.block === "similar" ? matches : choices(model)
const Pane = OpenTui.component({ name: "IntakePane", model: State, message: Msg }).make({
	init: () => ({ nav: point(start("add"), "add", "add"), height: 10, add: initialCreate(), decide: initialTriage(), result: "" }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }),
		Resize: ($, { height }) => $.evolve({ height }),
		Open: ($, { id }) => $.evolve({ result: `open:${id}` }),
		Mark: ($, { id }) => $.evolve({ nav: point($.model.nav, "compare", "another"), result: `compare:${id}` }),
		Add: ($, { msg }) => {
			const { model, event } = createStep(props, $.model.add, msg)
			if (event) return $.evolve({ add: model, nav: point($.model.nav, "similar", "open:old"), result: `${event.title}:${event.values.status}` })
			return $.evolve({ add: model, nav: msg._tag === "ClickedAdd" ? point($.model.nav, "add", "title", true) : $.model.nav })
		},
		Decide: ($, { msg }) => {
			const { model, events } = triageStep(compare, $.model.decide, msg)
			const first = events[0]
			return $.evolve({ decide: model, result: first?._tag === "MarkedDuplicate" ? `marked:${first.of}` : "" })
		},
	},
	subscriptions: ({ model }) => [actionKeys([{ id: model.nav.block, x: 0, y: 0, items: panel(model).items }], model.nav, move)],
	view: (h, model) => {
		const at = cursor(model.nav.block, model.nav, move)
		return h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(Msg.Resize))).children(
			model.nav.block === "add" ? InlineCreate(h, at, create(model), model.height) : model.nav.block === "similar"
				? SimilarList(h, at, matches, model.height) : TriageActions(h, at, choices(model), model.height))
	},
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 52, height: 10 })
	yield* app.render
	yield* app.settle
	yield* app.click(5, 1)
	yield* app.typeText("Sync")
	yield* app.resize(24, 6)
	assert.equal(app.root.model()?.add.title, "Sync")
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressArrow("down")
	assert.match(app.captureFrame(), /Stage: Active/u)
	yield* app.pressEnter
	assert.equal(app.root.model()?.add.picked.status, "active")
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(app.root.model()?.result, "Sync:active")
	yield* app.resize(64, 9)
	assert.match(app.captureFrame(), /96% alike, closed/u)
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.equal(app.root.model()?.result, "compare:old")
	assert.match(app.captureFrame(), /Duplicate of · X-7 Sync/u)
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(app.root.model()?.result, "marked:old")
	console.log("PASS OpenTUI create, match and compare")
}).pipe(Effect.scoped, Effect.runPromise)
