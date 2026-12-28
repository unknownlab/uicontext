import { accepted, pending, refused } from "../../../src/domain/Outcome.ts"
import { UploadQueue, type UploadItem } from "../../../src/native/UploadQueue.ts"
import { type Draw, padded } from "../demo.ts"

// A snapshot for the manual, not a transfer service. No timers or invented completion events.
const batch: ReadonlyArray<UploadItem> = [
	{ id: "scan", name: "Receipt.pdf", type: "application/pdf", size: 524288, outcome: accepted("scan") },
	{ id: "photo", name: "Workshop.jpg", type: "image/jpeg", size: 8388608, loaded: 3145728, outcome: pending("photo") },
	{ id: "list", name: "Inventory.csv", type: "text/csv", size: 4096, outcome: refused("list", "Connection interrupted") },
]

const Queue: Draw = (h, s) => {
	const files = s.get("files", batch)
	const change = (id: string, patch: Partial<UploadItem>) => s.to("files", files.map((f) => f.id === id ? { ...f, ...patch } : f))
	const remove = ({ id }: { readonly id: string }) => s.to("files", files.filter((f) => f.id !== id))
	return UploadQueue(h, {
		props: { label: "Uploads", files, pausable: true },
		onEmit: {
			RequestedPause: ({ id }) => change(id, { paused: true }),
			RequestedResume: ({ id }) => change(id, { paused: false }),
			RequestedRetry: ({ id }) => change(id, { outcome: pending(id), loaded: 0 }),
			RequestedCancel: remove, RequestedRemove: remove,
			RequestedClearDone: () => s.to("files", files.filter((f) => f.outcome?._tag !== "Accepted")),
		},
	})
}

export default padded(Queue)
