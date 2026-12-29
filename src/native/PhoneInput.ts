import * as Native from "@effect/ui-native/Native"
import { PhoneInputLogic, PhoneInputMessage, formatPhone, offered, shownOf } from "../PhoneInput.core.ts"
import { countryName, flagOf } from "../domain/Region.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { phoneInputLabels } from "../locale/en/phoneInput.ts"
import { Combobox } from "./Picker.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { PhoneInputProps, PhoneInputEvents, phoneCountries, formatPhone, parsePhone, isValidPhone, toE164 } from "../PhoneInput.core.ts"
const { t } = labels(phoneInputLabels)

/** Search by country or dial code. Typing a prefix and picking a country use the same controlled
 * transition as the web field; a rejected edit must never become the displayed number. */
export const phoneEditor = (picker: typeof Combobox, input: typeof TextField) => Native.component(PhoneInputLogic).make({
	view: (h, model) => {
		const props = h.props
		const { country, text } = shownOf(props, model)
		const locale = props.locale ?? localeRead(h)?.locale
		const label = props.label ?? "Phone number"
		const id = props.field?.id ?? "phone"
		const theme = themeOf(h)
		const options = offered(props).map(({ code, dial }) => ({
			value: code, label: `${countryName(code, locale)} +${dial}`, glyph: { _tag: "Text" as const, text: flagOf(code) },
		}))
		const name = t(h, "phoneInput.countryCallingCodeName", { name: countryName(country.code, locale), dial: country.dial })
		return h.view.style({ gap: theme.space.xs }).children(
			picker(h, {
				key: "country",
				props: { name, options, selected: country.code, empty: { value: "", label: name, glyph: { _tag: "Text", text: "" } }, disabled: props.disabled },
				onEmit: { RequestedChange: ({ value }) => PhoneInputMessage.PickedCountry({ code: value }) },
			}),
			input(h, {
				label, testID: id, value: text, disabled: props.disabled, keyboard: "phone-pad", autoCorrect: false,
				required: props.field?.["aria-required"] === "true",
				error: props.field?.["aria-invalid"] === "true" ? `Check ${label.toLowerCase()}.` : undefined,
				placeholder: formatPhone("1234567890123".slice(0, Math.max(...country.lengths)), country),
				onBlur: PhoneInputMessage.LeftField(), onChange: (text) => PhoneInputMessage.UpdatedText({ text }),
			}),
		)
	},
})

export const PhoneInput = phoneEditor(Combobox, TextField)
