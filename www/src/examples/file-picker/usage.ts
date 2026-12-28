import type * as Native from "@effect/ui-native/Native"
import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { filePickerLayer, PickedFile, sampleFilePicker } from "../../../../src/FilePicker.core.ts"
import { FilePicker } from "../../../../src/native/FilePicker.ts"

const Message = UiSchema.TaggedEnum({ PickedImport: { file: PickedFile } })

// App pickers return assets, null on cancellation, or "denied".
declare const documents: { pick: (o: { type: ReadonlyArray<string>; multiple: boolean }) => Promise<{ canceled: boolean; assets: ReadonlyArray<{ uri: string; name: string; mimeType?: string; size?: number }> }> }
declare const photoLibrary: { pick: (o: { multiple: boolean }) => Promise<{ canceled: boolean; assets: ReadonlyArray<{ uri: string; width: number; height: number }> }> }
declare const fileSystem: { readAsString: (uri: string) => Promise<string> }

export const Pickers = filePickerLayer({
	maxReadBytes: 4 * 1024 * 1024, // For large files omit `read` and stream the URIs.
	files: async ({ accept, multiple }) => {
		const picked = await documents.pick({ type: accept, multiple })
		return picked.canceled ? null : picked.assets
	},
	photos: async ({ multiple }) => {
		const picked = await photoLibrary.pick({ multiple })
		return picked.canceled ? null : picked.assets
	},
	readText: (uri) => fileSystem.readAsString(uri),
})

// The app provides its pickers; tests and demos provide `sampleFilePicker()`
const ImportButton = FilePicker.pipe(Component.provide(Pickers))
export const PreviewImportButton = FilePicker.pipe(Component.provide(sampleFilePicker()))

export const ImportNote = (h: Native.H<typeof Message.Type>) =>
	ImportButton(h, {
		key: "import",
		props: { label: "Import a file", accept: [".md", ".csv"], read: "text" },
		onEmit: { Picked: ({ files }) => Message.PickedImport({ file: files[0]! }) },
	})
