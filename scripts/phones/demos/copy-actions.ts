import { CopyActions } from "../../../src/native/CopyActions.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { padded } from "../demo.ts"

export default padded((h, state) => {
	const { type, color, space } = themeOf(h)
	const result = state.get("result", "")
	return h.view.style({ gap: space.md }).children(
		h.text.style({ ...type.section, color: color.fg }).children("ENG-42 · Round each line"),
		CopyActions(h, {
			props: { label: "Copy issue details", emphasis: "outline", items: [
				{ id: "link", label: "Copy issue link", icon: "link", value: "https://issues.example/ENG-42" },
				{ id: "key", label: "Copy issue key", icon: "tag", value: "ENG-42" },
				{ id: "branch", label: "Copy branch name", icon: "branch", value: "eng-42-round-each-line" },
			] },
			onEmit: {
				Copied: ({ value }) => state.to("result", `Copied: ${value}`),
				CopyFailed: ({ value }) => state.to("result", `Copy manually: ${value}`),
			},
		}),
		!!result && h.text.prop("selectable", true).prop("accessibilityLiveRegion", "polite").style({ ...type.body, color: color.fg }).children(result),
	)
})
