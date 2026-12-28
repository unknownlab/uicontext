import type { UploadWords } from "../domain/Upload.ts"
import { countLabel, type LabelOwner, labels } from "../locale/labels.ts"
import { uploadLabels } from "../locale/en/upload.ts"

const words = labels(uploadLabels)

/** The upload sentences (hints, refusals, totals) in the reader's language. */
export const uploadWords = (from: LabelOwner, locale?: string): UploadWords => ({
	say: (key, vars) => words.t(from, key, vars),
	files: (n) => countLabel(from, n, "file", locale),
})
