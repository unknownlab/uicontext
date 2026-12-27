import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Composer } from "../../src/tui/Composer.ts"

// The history has room to shrink; the input needs a row of its own between its borders.
const Chat = OpenTui.component({ name: "Chat", model: Schema.Null, message: Schema.Never }).make({
	init: () => null,
	update: {},
	view: (h) => h.box.style({ height: "100%", flexDirection: "column" }).children(
		h.box.style({ height: 16, flexShrink: 1 }).children(h.text("History")),
		Composer(h, { props: { label: "Reply", autoFocus: true } }),
	),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Chat, {}, { width: 80, height: 24 })
	yield* app.typeText("Draft")
	for (const height of [16, 24]) {
		yield* app.resize(54, height)
		if (height === 16) yield* app.typeText("42")
		const frame = yield* app.render
		assert.match(frame, /╭[^\n]*Reply[^\n]*╮ *\n *│ *Draft42 *│ *\n *╰/u)
	}
}).pipe(Effect.scoped, Effect.runPromise)
