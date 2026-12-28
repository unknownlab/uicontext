import { Deferred, Effect, Stream } from "effect"
import { expect, it } from "vitest"
import { AddPickedUploads, ChangePickedUpload, ClearDonePickedUploads, makePickedUploads, pickedUploadsLayer,
	PickedUploads, type PickedUpload, type UploadItem, UploadFailed } from "../../src/native/UploadQueue.ts"
import { uploadStatus } from "../../src/domain/Upload.ts"
import { run } from "./native.ts"

const pick = (id: string): PickedUpload => ({ id, name: `${id}.mov`, type: "video/mp4", size: 2 ** 34, uri: `content://library/${id}` })
const wait = (items: Stream.Stream<ReadonlyArray<UploadItem>>, check: (files: ReadonlyArray<UploadItem>) => boolean) =>
	items.pipe(Stream.filter(check), Stream.runHead, Effect.map((head) => head._tag === "Some" ? head.value : []))

it("runs the actual commands over URI sources, stops the stream on pause and resumes at the last byte", () => {
	const sends: Array<[PickedUpload, number]> = []
	const closed: string[] = []
	const layer = pickedUploadsLayer({
		resumable: true,
		send: (file, from) => {
			sends.push([file, from])
			return (from === 0 ? Stream.make(2 ** 33).pipe(Stream.concat(Stream.never)) : Stream.make(file.size))
				.pipe(Stream.ensuring(Effect.sync(() => { closed.push(file.id) })))
		},
	}, { concurrency: 1 })
	return run(Effect.gen(function* () {
		const queue = yield* PickedUploads
		const add = yield* AddPickedUploads
		const change = yield* ChangePickedUpload
		const clear = yield* ClearDonePickedUploads
		const first = { ...pick("one"), base64: "not retained" }
		yield* add({ files: [first, pick("two")] })
		const items = yield* wait(queue.items, (files) => files[0]?.loaded === 2 ** 33)
		expect(items.map(uploadStatus)).toEqual(["uploading", "queued"])
		expect(items[0]).not.toHaveProperty("uri")
		expect(sends).toEqual([[pick("one"), 0]])
		yield* change({ id: "one", action: "pause" })
		expect(closed).toEqual(["one"])
		const paused = yield* wait(queue.items, (files) => files[1]?.loaded === 2 ** 33)
		expect(paused.map(uploadStatus)).toEqual(["paused", "uploading"])
		yield* change({ id: "one", action: "resume" })
		yield* change({ id: "two", action: "cancel" })
		const done = yield* wait(queue.items, (files) => files[0]?.outcome?._tag === "Accepted")
		expect(done).toHaveLength(1)
		expect(sends).toEqual([[pick("one"), 0], [pick("two"), 0], [pick("one"), 2 ** 33]])
		expect(closed).toContain("two")
		yield* clear({})
		expect(yield* wait(queue.items, () => true)).toEqual([])
	}).pipe(Effect.provide(layer)))
})

it.each([true, false])("retries a refusal with resumable=%s and ignores retries of completed files", (resumable) =>
	Effect.runPromise(Effect.scoped(Effect.gen(function* () {
		const offsets: number[] = []
		const queue = yield* makePickedUploads({ resumable, send: (file, from) => {
			offsets.push(from)
			return offsets.length === 1 ? Stream.make(40, 35, Number.NaN).pipe(Stream.concat(Stream.fail(new UploadFailed({ reason: "offline" })))) : Stream.make(file.size)
		} })
		yield* queue.add([pick("a")])
		const failed = yield* wait(queue.items, (files) => files[0]?.outcome?._tag === "Refused")
		expect(failed[0]).toMatchObject({ loaded: 40, outcome: { reason: "offline" } })
		yield* queue.change("a", "retry")
		yield* wait(queue.items, (files) => files[0]?.outcome?._tag === "Accepted")
		yield* queue.change("a", "retry")
		expect(offsets).toEqual([0, resumable ? 40 : 0])
	}))))

it("interrupts the active source without starting a waiting file when the screen closes", async () => {
	const events: string[] = []
	await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
		const queue = yield* makePickedUploads({ resumable: false, send: ({ id }) => {
			events.push(`open:${id}`)
			return Stream.make(1).pipe(Stream.concat(Stream.never), Stream.ensuring(Effect.sync(() => { events.push(`close:${id}`) })))
		} }, { concurrency: 1 })
		yield* queue.add([pick("one"), pick("two")])
		yield* wait(queue.items, (items) => items[0]?.loaded === 1)
	})))
	expect(events).toEqual(["open:one", "close:one"])
})

it("starts each queued source once when two slots become free together", () => Effect.runPromise(Effect.scoped(Effect.gen(function* () {
	const release = yield* Deferred.make<void>()
	const calls: string[] = []
	const queue = yield* makePickedUploads({ resumable: false, send: (file) => {
		calls.push(file.id)
		return Stream.fromEffect(Deferred.await(release).pipe(Effect.as(file.size)))
	} }, { concurrency: 2 })
	yield* queue.add([pick("a"), pick("b"), pick("c"), pick("d")])
	expect(calls).toEqual(["a", "b"])
	yield* Deferred.succeed(release, undefined)
	yield* wait(queue.items, (files) => files.every((f) => uploadStatus(f) === "done"))
	expect(calls).toEqual(["a", "b", "c", "d"])
}))))
