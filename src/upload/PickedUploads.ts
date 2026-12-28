import { Command, Query } from "effect/ui"
import { Context, Effect, Layer, Schema } from "effect"
import { UploadItem } from "../domain/Upload.ts"
import { makeTransfers, type TransferTransport } from "./Transfers.ts"

export { UploadFailed, type UploadAction } from "./Transfers.ts"

/** The URI and metadata from PickFiles, without any inline text, bytes or image previews. */
export const PickedUpload = /* @__PURE__ */ Schema.Struct({
	id: Schema.String, name: Schema.String, type: Schema.String, size: Schema.Finite, uri: Schema.String,
})
export type PickedUpload = typeof PickedUpload.Type
export type PickedTransport = TransferTransport<PickedUpload>

/** The application owns URI access and the actual byte stream. Request a pick without `read`.
 * Each send must close its input and stop the network request on interruption. Re-adding an ID
 * cancels the previous attempt. Only display metadata and progress reach the query. */
export const makePickedUploads = (transport: PickedTransport, options: { readonly concurrency?: number } = {}) =>
	Effect.gen(function* () {
		const queue = yield* makeTransfers(transport, options, {
			initial: () => undefined,
			queued: ({ name, type, size }, id) => ({ id, name, type, size, loaded: 0 }),
		})
		return {
			...queue,
			add: (files: ReadonlyArray<PickedUpload>) => queue.add(
				files.map(({ id, name, type, size, uri }) => ({ id, name, type, size, uri })), files.map((file) => file.id)),
		}
	})

export class PickedUploads extends Context.Service<PickedUploads, Effect.Success<ReturnType<typeof makePickedUploads>>>()("uicontext/PickedUploads") {}

export class WatchPickedUploads extends Query.StreamService<WatchPickedUploads>()("upload/WatchPickedUploads", {
	success: Schema.Array(UploadItem),
}) {
	static readonly layer = this.toLayer(PickedUploads.useSync((uploads) => () => uploads.items))
}

export class AddPickedUploads extends Command.Service<AddPickedUploads>()("upload/AddPickedUploads", {
	args: { files: Schema.Array(PickedUpload) },
}) {
	static readonly layer = this.toLayer(PickedUploads.useSync((uploads) => ({ files }) => uploads.add(files)))
}

export class ChangePickedUpload extends Command.Service<ChangePickedUpload>()("upload/ChangePickedUpload", {
	args: { id: Schema.String, action: Schema.Literals(["pause", "resume", "cancel", "retry", "remove"]) },
}) {
	static readonly layer = this.toLayer(PickedUploads.useSync((uploads) => ({ id, action }) => uploads.change(id, action)))
}

export class ClearDonePickedUploads extends Command.Service<ClearDonePickedUploads>()("upload/ClearDonePickedUploads", {}) {
	static readonly layer = this.toLayer(PickedUploads.useSync((uploads) => () => uploads.clearDone))
}

/** Provide one queue at the screen or application boundary, not one per row. */
export const pickedUploadsLayer = (transport: PickedTransport, options: { readonly concurrency?: number } = {}) =>
	Layer.mergeAll(WatchPickedUploads.layer, AddPickedUploads.layer, ChangePickedUpload.layer, ClearDonePickedUploads.layer).pipe(
		Layer.provideMerge(Layer.effect(PickedUploads, makePickedUploads(transport, options))),
	)
