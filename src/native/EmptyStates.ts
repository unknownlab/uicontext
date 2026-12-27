import * as Native from "@effect/ui-native/Native"
import { EmptyStateLogic, EmptyStateMessage as Msg } from "../blocks/saas/EmptyState.core.ts"
import { Button } from "./Button.ts"
import { EmptyState as Panel } from "./EmptyState.ts"
import { themeOf } from "./Theme.ts"

export { EmptyAction, EmptyStateProps, EmptyStateEvents } from "../blocks/saas/EmptyState.core.ts"
const marks = { folder: "▤", search: "⌕", inbox: "▱", check: "✓", file: "▧", users: "◎", receipt: "≡" }

/** Like the web block, with routing owned by the app: every action emits its ID, including links. */
export const EmptyState = Native.component(EmptyStateLogic).make({
	view: (h) => {
		const props = h.props
		const theme = themeOf(h)
		const done = props.kind === "done"
		return h.view.prop("accessibilityLiveRegion", props.kind === "first-run" ? "none" : "polite")
			.style(done ? {} : { borderColor: theme.color.lineStrong, borderWidth: theme.stroke.hairline, borderStyle: "dashed", borderRadius: theme.corner.card })
			.children(Panel(h, {
				title: props.title, hint: props.hint, headingLevel: 2,
				icon: marks[props.icon ?? (done ? "check" : props.kind === "first-run" ? "folder" : "search")],
				actions: [
					props.suggestion !== undefined && Button(h, { label: `Did you mean ${props.suggestion}?`, emphasis: "ghost", onPress: Msg.ClickedSuggestion() }),
					...(props.actions ?? []).map((action) => Button(h, { label: action.label, tone: action.primary ? "primary" : "neutral", onPress: Msg.ClickedAction({ id: action.id }) }).key(action.id)),
				],
			}))
	},
})
