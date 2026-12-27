import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { FileBrowserLogic, FileBrowserMessage as Msg } from "../../FileBrowser.core.ts"
import { fileBrowserView, fileKey } from "../FileBrowserView.ts"
import { DesktopButton } from "./Button.ts"
import { keyReceiver } from "./Keys.ts"
import { DesktopCombobox } from "./Picker.ts"
import { editor, focusEditor } from "./Reveal.ts"
import { DesktopField } from "./TextField.ts"

const Focus = UiSchema.TaggedEnum({ Focused: { inside: Schema.Boolean } })
export const DesktopFileBrowser = Native.component(FileBrowserLogic, { message: Focus, model: Schema.Struct({ inside: Schema.Boolean }) }).make({
	init: () => ({ inside: false }),
	update: {
		Focused: ($, { inside }) => $.evolve({ inside }),
		ClickedItem: ($) => $.run(focusEditor.make({})),
		ClickedRename: ($) => $.run(focusEditor.make({})),
		PressedDraftKey: ($) => $.run(focusEditor.make({})),
		PressedKey: ($, { key }) => key === "F2" && $.model.renaming !== null ? $.run(focusEditor.make({})) : $.model,
	},
	view: (h, model) => {
		const base = h.props.id ?? "files"
		return h.view.style({ flex: 1, minHeight: 0 }).children(
			model.renaming === null && keyReceiver(h, `${base}-keys`, fileKey, (inside) => Focus.Focused({ inside })),
			fileBrowserView<typeof Focus.Type>(h, h.props, model, {
				button: DesktopButton, pointer: { inside: model.inside },
				picker: (props) => DesktopCombobox(h, { props, onEmit: ({ value }) => Msg.PickedMoveTo({ to: value }) }),
				rename: (label) => DesktopField(h, { id: `${base}-rename`, label, value: model.draft, onChange: (name) => Msg.UpdatedDraft({ name }),
					onKey: (key) => key === "Escape" ? Msg.PressedDraftKey({ key }) : undefined, onSubmit: Msg.PressedDraftKey({ key: "Enter" }) }).ref(editor),
			}),
		)
	},
})
