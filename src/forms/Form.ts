import { Command } from "effect/ui"
import { Effect, Schema } from "effect"
import { fieldId, type Path } from "./Form.core.ts"

export {
	addRow, fieldId, getAt, make, moveRow, removeRow, setAt, under,
	type Checks, type FieldState, type Form, type FormError, type FormMode, type FormOptions, type FormState,
	type Path, type Typed, type Validated, type ValuesOf,
} from "./Form.core.ts"

const FocusField = /* @__PURE__ */ Command.make("Form.FocusField", { args: { id: Schema.String } }, ({ id }) =>
	Effect.sync(() => {
		const element = document.getElementById(id)
		// a group's id is on its wrapper: focus the first control inside it
		const target = element instanceof HTMLElement && element.matches("input, select, textarea, button, [tabindex]")
			? element
			: element?.querySelector<HTMLElement>("input, select, textarea, button, [tabindex]")
		target?.focus()
		target?.scrollIntoView({ block: "center", behavior: "auto" })
	}),
)

/** Focuses a field's control after the render, and scrolls it into the middle of the view. */
export const focusField = (form: string, path: Path) => FocusField.make({ id: fieldId(form, path) }).pipe(Command.asNoop)

/** Focuses the element with this id after the render: a wizard step's heading. */
export const focusId = (id: string) => FocusField.make({ id }).pipe(Command.asNoop)
