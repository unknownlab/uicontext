import type { OpenTui } from "@effect/ui-opentui"
import type { ToastPost } from "../Toast.core.ts"
import type { ToastQueue } from "../ToastQueue.ts"
import { labels } from "../locale/labels.ts"
import { toastLabels } from "../locale/en/toast.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { Status } from "./Status.ts"

export { postToast, ToastPost } from "../Toast.core.ts"
export * from "../ToastQueue.ts"
const { t } = labels(toastLabels)

/** Keep notifications in their own block. The newest is visible until the user navigates away. */
export const toastItems = <M>(queue: ToastQueue, options: {
	readonly onDismiss: (post: ToastPost) => M
	readonly action?: (post: ToastPost) => { readonly label: string; readonly onPress: M; readonly busy?: boolean } | undefined
}) => {
	const items: Array<Action<M> & { readonly post: ToastPost; readonly dismiss: boolean }> = []
	for (const { post } of [...queue].reverse()) {
		const key = `${post.n}:${post.toast.id}`
		const action = options.action?.(post)
		if (action) items.push({ ...action, post, dismiss: false, id: `act:${key}`, x: 0, y: items.length, disabled: !!action.busy })
		items.push({ post, dismiss: true, id: `dismiss:${key}`, x: 0, y: items.length, label: "", activate: () => options.onDismiss(post) })
	}
	return { items }
}

export const Toaster = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof toastItems<M>>, visible: number) => {
	const active = list.items.find((item) => item.id === at.focus.last[at.block]) ?? list.items[0]
	if (!active) return null
	const { toast } = active.post
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		Status(h, { label: toast.description ? `${toast.title} · ${toast.description}` : toast.title, tone: toast.variant ?? "neutral" }),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, `${item.dismiss ? t(h, "toast.dismissNotification") : item.label}: ${item.post.toast.title}`), visible))
}
