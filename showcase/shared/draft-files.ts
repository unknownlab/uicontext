import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { Component, Route, RouterStack, UiSchema } from "effect/ui"
import { DesktopRecordFiles, initialFiles, RecordFilesProps } from "../../src/native/desktop/RecordFiles.ts"

const Press = UiSchema.TaggedEnum({ Preview: {} })
// ThumbnailTile needs a router even when the only attachment is plain text.
const routes = Route.union({ Home: Route.make("/") })
export const DraftFiles = Native.component({ name: "DraftFiles", props: RecordFilesProps, model: Schema.Null, message: Press, events: Press }).make({
	init: () => null,
	update: { Preview: ($) => $.emit(Press.Preview()) },
	view: (h) => DesktopRecordFiles(h, h.props, initialFiles(), { open: () => Press.Preview(), send: () => Press.Preview() }),
}).pipe(Component.provide(RouterStack.layer({ routes })))
