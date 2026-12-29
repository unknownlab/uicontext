import { Effect, Schema, Stream } from "effect"
import { Subscription } from "effect/ui"
import { ToastPost } from "./Toast.core.ts"

/** Store the queue on the screen owner. All times use the same monotonic clock in milliseconds. */
export const ToastEntry = /* @__PURE__ */ Schema.Struct({ post: ToastPost, deadline: Schema.NullOr(Schema.Finite), remaining: Schema.NullOr(Schema.Finite) })
export type ToastEntry = typeof ToastEntry.Type
export const ToastQueue = /* @__PURE__ */ Schema.Array(ToastEntry)
export type ToastQueue = typeof ToastQueue.Type

/** Replacement restarts the lifetime, even if a pointer was holding the previous post. */
export const enqueueToast = (queue: ToastQueue, post: ToastPost, now: number, limit = 3): ToastQueue => {
	const timeout = post.toast.timeout ?? 5000
	const entry = { post, deadline: timeout > 0 && Number.isFinite(timeout) ? now + timeout : null, remaining: null }
	return [...queue.filter((item) => item.post.toast.id !== post.toast.id), entry].slice(-Math.max(1, Math.floor(limit)))
}

const same = (entry: ToastEntry, post: ToastPost) => entry.post.n === post.n && entry.post.toast.id === post.toast.id
export const holdToast = (queue: ToastQueue, post: ToastPost, now: number, hold: boolean): ToastQueue => queue.map((item) => {
	if (!same(item, post)) return item
	if (hold && item.deadline !== null) return { post, deadline: null, remaining: Math.max(0, item.deadline - now) }
	if (!hold && item.remaining !== null) return { post, deadline: now + item.remaining, remaining: null }
	return item
})

/** Pass the scheduled deadline on expiry, not on explicit dismissal. Reject stale timer deliveries. */
export const dismissToast = (queue: ToastQueue, post: ToastPost, deadline?: number): ToastQueue =>
	queue.filter((entry) => !same(entry, post) || (deadline !== undefined && deadline !== entry.deadline))

/** Subscribe at the owning component; stable deadlines prevent a redraw from extending a timeout. */
export const toastTimers = <M>(queue: ToastQueue, now: number, expired: (post: ToastPost, deadline: number) => M) => queue.flatMap(({ post, deadline }) => {
	if (deadline === null) return []
	return [Subscription.make(`toast:${post.toast.id}`, [post.n, deadline], () => Stream.fromEffect(
		Effect.as(Effect.sleep(Math.max(0, deadline - now)), expired(post, deadline))))]
})
