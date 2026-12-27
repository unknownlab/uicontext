import * as Native from "@effect/ui-native/Native"
import { FileBrowserLogic, FileBrowserMessage as Msg } from "../FileBrowser.core.ts"
import { Button } from "./Button.ts"
import { fileBrowserView } from "./FileBrowserView.ts"
import { fieldRef, focusField } from "./Form.ts"
import { Combobox } from "./Picker.ts"
import { TextField } from "./TextField.ts"

export { FileBrowserProps, FileBrowserEvents, FileItem } from "../FileBrowser.core.ts"
export const FileBrowser = Native.component(FileBrowserLogic).make({
	update: { ClickedRename: ($) => $.model.renaming === null ? $.model : $.run(focusField("files", "name")) },
	view: (h, model) => fileBrowserView<never>(h, h.props, model, {
		button: Button,
		picker: (props) => Combobox(h, { props, onEmit: ({ value }) => Msg.PickedMoveTo({ to: value }) }),
		rename: (label) => TextField(h, { label, testID: `${h.props.id ?? "files"}-rename`, inputRef: fieldRef("files", "name"),
			value: model.draft, autoCorrect: false, onChange: (name) => Msg.UpdatedDraft({ name }), onSubmit: Msg.PressedDraftKey({ key: "Enter" }) }),
	}),
})
