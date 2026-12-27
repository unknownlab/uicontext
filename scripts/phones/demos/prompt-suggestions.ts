import { promptOf, PromptSuggestions } from "../../../src/native/PromptSuggestions.ts"
import { rows, screen } from "../demo.ts"

export default screen((h, s) => PromptSuggestions(h, {
	suggestions: [{ id: "plan", title: "Plan a launch", detail: "for a mobile app in six weeks" }, { id: "edit", title: "Edit my draft", detail: "for clarity and tone" }],
	onSelect: (item) => s.to("prompt", promptOf(item)),
}), (h, s) => rows(h, s.get("prompt", "Choose a prompt to try")))
