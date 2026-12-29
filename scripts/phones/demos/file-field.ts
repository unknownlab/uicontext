import { FileField } from "../../../src/native/FileField.ts"
import { screen } from "../demo.ts"

const file = { id: "notes", name: "Notes.txt", size: 1200, type: "text/plain", outcome: { _tag: "Accepted" as const, request: "notes" } }
export default screen((h, s) => FileField(h, { label: "Attachment", value: s.get("chosen", true) ? [file] : [],
	onChoose: s.to("chosen", true), onRetry: () => s.to("chosen", true), onRemove: () => s.to("chosen", false) }))
