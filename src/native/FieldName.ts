import { formControlsLabels } from "../locale/en/formControls.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"

const { t } = labels(formControlsLabels)

/** Keep the visible label in the spoken name. The dictionary owns punctuation and word order. */
export const fieldName = (h: LabelOwner, label: string, required?: boolean) =>
	required ? t(h, "formControls.requiredLabel", { label }) : label
