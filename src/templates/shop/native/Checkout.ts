import type * as Native from "@effect/ui-native/Native"
import { Option, Schema } from "effect"
import { TextField } from "../../../native/TextField.ts"
import { RadioGroup } from "../../../native/RadioGroup.ts"
import { Combobox } from "../../../native/Picker.ts"
import { themeOf } from "../../../native/Theme.ts"
import { Delivery, deliveryLabel } from "../domain/Basket.ts"
import { countries, OrderDetails } from "../domain/Order.ts"

const labels = {
	name: "Full name", email: "Email", line1: "Street address", line2: "Apartment or floor", city: "City or town", postcode: "Postcode or ZIP code",
}
export const Field = /* @__PURE__ */ Schema.Literals(["name", "email", "line1", "line2", "city", "postcode"])
type Field = typeof Field.Type
export const Draft = /* @__PURE__ */ Schema.Struct({ name: Schema.String, email: Schema.String, line1: Schema.String, line2: Schema.String, city: Schema.String, postcode: Schema.String, country: OrderDetails.fields.country, delivery: Delivery })
export const initialDetails: typeof Draft.Type = { name: "", email: "", line1: "", line2: "", city: "", postcode: "", country: "United States", delivery: "standard" }

// Decode the same schema the Web checkout uses. A decoded value (including trimmed fields) is
// the only thing that can reach PlaceOrder. There is deliberately no card or payment input.
export const detailsOf = (draft: OrderDetails) => Option.getOrUndefined(Schema.decodeUnknownOption(OrderDetails)(draft))
const invalid = (draft: OrderDetails, field: Field) => {
	if (field === "line2") return draft.line2 !== undefined && draft.line2.length > 120 ? "Use 120 characters or fewer." : undefined
	if (Option.isSome(Schema.decodeUnknownOption(OrderDetails.fields[field])(draft[field]))) return undefined
	return field === "email" ? "Enter an email like name@example.com" : `Check ${labels[field].toLowerCase()}.`
}
export const Checkout = <M>(h: Native.H<M>, options: {
	readonly draft: OrderDetails
	readonly validate: boolean
	readonly busy: boolean
	readonly update: (field: Field, value: string) => M
	readonly country: (name: string) => M
	readonly delivery: (value: string) => M
}) => {
	const { draft, busy } = options
	const t = themeOf(h)
	return h.view.style({ gap: t.space.md }).children(
		Field.literals.map((field) => TextField(h, {
			key: field, testID: `checkout-${field}`, label: labels[field], value: draft[field] ?? "", optional: field === "line2", required: field !== "line2",
			disabled: busy, error: options.validate ? invalid(draft, field) : undefined, autoCorrect: false,
			keyboard: field === "email" ? "email-address" : "default", autoCapitalize: field === "email" ? "none" : field === "postcode" ? "characters" : "words",
			onChange: (value) => options.update(field, value),
		})),
		Combobox(h, { key: "country", props: { name: "Country", selected: draft.country, disabled: busy, empty: { label: "Choose a country", value: "", glyph: { _tag: "Text", text: "" } },
			options: countries.map((label) => ({ label, value: label, glyph: { _tag: "Text", text: "" } })) },
			onEmit: { RequestedChange: ({ value }) => options.country(value) } }),
		RadioGroup(h, { label: "Delivery", options: Delivery.literals.map((value) => ({ value, label: deliveryLabel[value] })), value: draft.delivery, disabled: busy, onChange: options.delivery }),
	)
}
