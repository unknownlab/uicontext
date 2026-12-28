import { Clock, Effect, Fiber, Schema, Scope, Semaphore, Stream, SubscriptionRef } from "effect"
import type { UploadItem } from "../domain/Upload.ts"

/** Why a transfer stopped: the sentence the queue shows under the file. */
export class UploadFailed extends Schema.TaggedError<UploadFailed>()("UploadFailed", { reason: Schema.String }) {}

export type UploadAction = "pause" | "resume" | "cancel" | "retry" | "remove"

export interface TransferTransport<Source> {
	/** Absolute byte positions, including `from`. Interrupting the stream must stop the transfer. */
	readonly send: (source: Source, from: number) => Stream.Stream<number, UploadFailed>
	readonly resumable: boolean
}

export interface TransferOptions {
	readonly concurrency?: number | undefined
	readonly initial?: ReadonlyArray<UploadItem> | undefined
	readonly idPrefix?: string | undefined
}

interface Sources<Source> {
	readonly initial: (item: UploadItem) => Source | undefined
	readonly queued: (source: Source, id: string) => UploadItem
}

/** A bounded queue shared by browser files and picked URIs. The source stays private unless
 * the host explicitly includes it in the snapshot (a browser's image preview). */
export const makeTransfers = <Source>(transport: TransferTransport<Source>, options: TransferOptions, adapter: Sources<Source>) =>
	Effect.gen(function* () {
		// Mark the queue closed before interrupting any worker. A worker's finalizer normally
		// fills its slot; on screen teardown that would open a new URI during shutdown.
		let closed = false
		const scope = yield* Effect.acquireRelease(Scope.make("parallel"), (workers, exit) => {
			closed = true
			return Scope.close(workers, exit)
		})
		const state = yield* SubscriptionRef.make<ReadonlyArray<UploadItem>>(options.initial ?? [])
		const running = new Map<string, Fiber.Fiber<void>>()
		const sources = new Map<string, Source>()
		for (const item of options.initial ?? []) {
			const source = adapter.initial(item)
			if (source !== undefined) sources.set(item.id, source)
		}
		const lock = yield* Semaphore.make(1)
		const capacity = options.concurrency ?? 3
		const concurrency = Number.isFinite(capacity) ? Math.max(1, Math.floor(capacity)) : 3
		let next = 0
		const patch = (id: string, f: (item: UploadItem) => UploadItem) =>
			SubscriptionRef.update(state, (items) => items.map((item) => item.id === id ? f(item) : item))

		// Only the pump starts work. Serialize it with add/change so two simultaneous completions
		// never start the same waiting item or exceed the concurrency limit.
		const pump: Effect.Effect<void> = Effect.gen(function* () {
			if (closed || running.size >= concurrency) return
			const items = yield* SubscriptionRef.get(state)
			for (const item of items) {
				if (running.size >= concurrency) break
				const source = sources.get(item.id)
				if (source !== undefined && !item.outcome && !item.paused && !running.has(item.id)) yield* start(item, source)
			}
		})

		const start = (item: UploadItem, source: Source): Effect.Effect<void> => Effect.gen(function* () {
			const request = item.id
			yield* patch(item.id, (i) => ({ ...i, outcome: { _tag: "Pending", request }, paused: false, rate: undefined }))
			let lastAt = yield* Clock.currentTimeMillis
			let lastLoaded = item.loaded ?? 0
			let rate: number | undefined
			const transfer = transport.send(source, lastLoaded).pipe(
				Stream.runForEach((loaded) => Effect.gen(function* () {
					if (!Number.isFinite(loaded) || loaded < 0) return
					const now = yield* Clock.currentTimeMillis
					const elapsed = (now - lastAt) / 1000
					if (elapsed >= 0.25 && loaded >= lastLoaded) {
						const sample = (loaded - lastLoaded) / elapsed
						rate = rate === undefined ? sample : rate * 0.7 + sample * 0.3
						lastAt = now
						lastLoaded = loaded
					}
					yield* patch(item.id, (i) => ({ ...i, loaded: Math.max(i.loaded ?? 0, Math.min(i.size, loaded)), rate }))
				})),
				Effect.matchEffect({
					onSuccess: () => patch(item.id, (i) => ({ ...i, loaded: i.size, rate: undefined, outcome: { _tag: "Accepted", request } })),
					onFailure: (error) => patch(item.id, (i) => ({ ...i, rate: undefined, outcome: { _tag: "Refused", request, reason: error.reason } })),
				}),
				Effect.ensuring(Effect.suspend(() => {
					// stop removes the slot before interrupting, and pumps after updating the snapshot.
					if (!running.delete(item.id) || closed) return Effect.void
					return lock.withPermit(pump)
				})),
			)
			running.set(item.id, yield* Effect.forkIn(transfer, scope))
		})

		const stop = (id: string) => Effect.gen(function* () {
			const fiber = running.get(id)
			running.delete(id)
			if (fiber !== undefined) yield* Fiber.interrupt(fiber)
		})

		const change = (id: string, action: UploadAction) => lock.withPermit(Effect.gen(function* () {
			const item = (yield* SubscriptionRef.get(state)).find((i) => i.id === id)
			if (!item) return
			switch (action) {
				case "pause":
					if (!transport.resumable || item.outcome?._tag === "Accepted" || item.outcome?._tag === "Refused") return
					yield* stop(id)
					yield* patch(id, (i) => ({ ...i, paused: true, rate: undefined }))
					break
				case "resume":
				case "retry":
					if (!sources.has(id) || (action === "resume" ? !item.paused : item.outcome?._tag !== "Refused")) return
					yield* patch(id, (i) => {
						const { outcome: _, ...rest } = i
						return { ...rest, paused: false, loaded: transport.resumable ? (i.loaded ?? 0) : 0 }
					})
					break
				case "cancel":
				case "remove":
					yield* stop(id)
					sources.delete(id)
					yield* SubscriptionRef.update(state, (items) => items.filter((i) => i.id !== id))
					break
			}
			yield* pump
		}))

		const add = (files: ReadonlyArray<Source>, ids?: ReadonlyArray<string>) => lock.withPermit(Effect.gen(function* () {
			const prefix = options.idPrefix ?? "upload"
			const added = new Map<string, UploadItem>()
			const assigned: string[] = []
			const reserved = new Set([...(yield* SubscriptionRef.get(state)).map((item) => item.id), ...(ids ?? [])])
			for (const [i, source] of files.entries()) {
				let id = ids?.[i]
				if (id === undefined) {
					do { id = `${prefix}-${++next}` } while (reserved.has(id))
				}
				yield* stop(id)
				sources.set(id, source)
				assigned.push(id)
				added.set(id, adapter.queued(source, id))
			}
			yield* SubscriptionRef.update(state, (items) => [...items.filter((item) => !added.has(item.id)), ...added.values()])
			yield* pump
			return assigned
		}))

		yield* lock.withPermit(pump)
		return {
			items: SubscriptionRef.changes(state), add, change, resumable: transport.resumable,
			clearDone: lock.withPermit(SubscriptionRef.update(state, (items) => items.filter((item) => {
				if (item.outcome?._tag !== "Accepted") return true
				sources.delete(item.id)
				return false
			}))),
		}
	})
