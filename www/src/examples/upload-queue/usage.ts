import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { UploadItem } from "../../../../src/domain/Upload.ts"
import { UploadQueue } from "../../../../src/upload/UploadQueue.ts"
import { only } from "../../../../src/Emit.ts"

const Message = UiSchema.TaggedEnum({
	RequestedFileChange: { id: Schema.String, action: Schema.Literals(["cancel", "retry", "remove"]) },
})

// `files` comes from your transfer: each file's bytes sent and its Outcome (Pending, Accepted, Refused).
// On Native, install upload-queue-native and import UploadQueue from native/UploadQueue.ts.
// Provide pickedUploadsLayer(transport) at the screen. Pass FilePicker results (without read)
// to AddPickedUploads.make({ files }), and read WatchPickedUploads for the queue's files.
// Route row requests to ChangePickedUpload and Clear finished to ClearDonePickedUploads.
// transport.send(file, from) streams absolute byte counts and must stop on interruption.
// Set pausable only when the transport can resume from that offset.
export const Attachments = (h: Html.H<typeof Message.Type>, files: ReadonlyArray<UploadItem>) =>
	UploadQueue(h, {
		props: { label: "Attachments", files },
		onEmit: only({
			RequestedCancel: ({ id }) => Message.RequestedFileChange({ id, action: "cancel" }),
			RequestedRetry: ({ id }) => Message.RequestedFileChange({ id, action: "retry" }),
			RequestedRemove: ({ id }) => Message.RequestedFileChange({ id, action: "remove" }),
		}),
	})
