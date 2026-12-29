import type * as Native from "@effect/ui-native/Native"
import type { ToastPost } from "../../Toast.core.ts"
import type { ToastQueue } from "../../ToastQueue.ts"
import { labels } from "../../locale/labels.ts"
import { toastLabels } from "../../locale/en/toast.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export { postToast, ToastPost } from "../../Toast.core.ts"
export * from "../../ToastQueue.ts"
const { t } = labels(toastLabels)

/** A pane-local stack; hovering suspends only that post. An action can reject without dismissal. */
export const DesktopToaster = <M>(h: Native.H<M>, options: {
	readonly queue: ToastQueue
	readonly onDismiss: (post: ToastPost) => M
	readonly onHold: (post: ToastPost, hold: boolean) => M
	readonly action?: (post: ToastPost) => { readonly label: string; readonly onPress: M; readonly busy?: boolean } | undefined
}) => {
	if (!options.queue.length) return null
	const theme = themeOf(h)
	return h.view.prop("role", "group").prop("accessibilityLabel", t(h, "toast.notifications"))
		.style({ gap: theme.space.xs, maxWidth: "100%", minWidth: 0 }).children(options.queue.map(({ post }) => {
			const { id, title, description, variant } = post.toast
			const action = options.action?.(post)
			const danger = variant === "danger"
			return h.view.key(`${id}:${post.n}`).on("pointerEnter", options.onHold(post, true)).on("pointerLeave", options.onHold(post, false))
				.style({ backgroundColor: theme.color.panel, borderRadius: theme.corner.control, padding: theme.space.sm, gap: theme.space.xs,
					borderColor: danger ? theme.color.danger : variant === "success" ? theme.color.success : theme.color.line, borderWidth: theme.stroke.hairline }).children(
					h.text.prop("role", danger ? "alert" : "status").prop("accessibilityLiveRegion", danger ? "assertive" : "polite")
						.style({ ...theme.type.control, color: theme.color.fg }).children(title, description ? ` · ${description}` : ""),
					h.view.style({ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: theme.space.xs }).children(
						action && DesktopButton(h, { ...action, emphasis: "soft" }),
						DesktopButton(h, { label: t(h, "toast.dismissNotification"), accessibilityLabel: `${t(h, "toast.dismissNotification")}: ${title}`,
							emphasis: "ghost", onPress: options.onDismiss(post) })),
				)
		}))
}
