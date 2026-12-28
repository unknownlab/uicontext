import { Effect } from "effect"
import { Locator, Play, Scene, Story } from "effect/ui/testing"
import { expect, it } from "vitest"
import { accepted, pending, refused } from "../../src/domain/Outcome.ts"
import { UploadQueue, type UploadItem } from "../../src/native/UploadQueue.ts"
import { UploadQueueMessage as Msg } from "../../src/upload/UploadQueue.core.ts"
import { role, run } from "./native.ts"

const file = (id: string): UploadItem => ({ id, name: `${id}.zip`, type: "application/zip", size: 2 ** 34 })
const active = { ...file("big"), loaded: 2 ** 33, rate: 2 ** 30, outcome: pending("big") }
const failed = (id: string) => ({ ...file(id), outcome: refused(id, "Storage full") })
const done = { ...file("sent"), outcome: accepted("sent") }
const button = (name: string) => role("button", { name })
const press = { x: 0, y: 0 }

it("exposes file-specific actions and requests transport changes without inventing progress", () => run(Effect.gen(function* () {
	const p = yield* Play.make(UploadQueue, { label: "Archives", pausable: true, locale: "en", files: [active, { ...file("hold"), paused: true }, failed("bad"), done, file("later")] })
	yield* p.expect(Locator.text("8 GB of 16 GB · 8 s left")).toExist()
	yield* p.expect(Locator.text("Storage full")).toExist()
	yield* p.fire(button("Pause big.zip"), "press", press)
	yield* p.expect(button("Resume big.zip")).toBeAbsent()
	yield* p.fire(button("Resume hold.zip"), "press", press)
	yield* p.fire(button("Retry bad.zip"), "press", press)
	yield* p.fire(button("Remove sent.zip"), "press", press)
	yield* p.fire(button("Cancel later.zip"), "press", press)
	yield* p.fire(button("Clear finished"), "press", press)
	expect(p.root.emitted).toEqual([
		{ _tag: "RequestedPause", id: "big" }, { _tag: "RequestedResume", id: "hold" }, { _tag: "RequestedRetry", id: "bad" },
		{ _tag: "RequestedRemove", id: "sent" }, { _tag: "RequestedCancel", id: "later" }, { _tag: "RequestedClearDone" },
	])
})))

it("rechecks the latest owner snapshot when a delayed press lands after completion or removal", () => {
	const props = { label: "Archives", files: [active], hideSummary: true }
	const scene = Scene.start(UploadQueue, props)
	scene.expect(button("Pause big.zip")).toBeAbsent()
	const s = Story.start(UploadQueue, props)
	s.send(Msg.ClickedPause({ id: "big" }))
	expect(s.current.emitted).toEqual([])
	const completed = { ...props, pausable: true, files: [{ ...active, outcome: accepted("big") }] }
	s.props(completed)
	scene.props(completed).expect(button("Clear finished")).toBeAbsent().expect(button("Remove big.zip")).toExist()
	for (const message of [Msg.ClickedPause({ id: "big" }), Msg.ClickedCancel({ id: "big" }), Msg.ClickedRetry({ id: "big" })]) {
		s.send(message)
		expect(s.current.emitted).toEqual([])
	}
	s.props({ ...props, files: [] })
	s.send(Msg.ClickedRemove({ id: "big" }))
	expect(s.current.emitted).toEqual([])
})

it("requests retries only for failed IDs in queue order", () => run(Effect.gen(function* () {
	const p = yield* Play.make(UploadQueue, { label: "Archives", files: [failed("a"), active, done, failed("z")] })
	yield* p.fire(button("Retry all"), "press", press)
	expect(p.root.emitted).toEqual([{ _tag: "RequestedRetry", id: "a" }, { _tag: "RequestedRetry", id: "z" }])
})))
