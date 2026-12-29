import { formatPhone, offered, PhoneInputMessage as Msg, type PhoneInputProps, shownOf } from "../PhoneInput.core.ts"
import { countryName } from "../domain/Region.ts"
import { labels, type LabelOwner, localeRead } from "../locale/labels.ts"
import { phoneInputLabels } from "../locale/en/phoneInput.ts"
import { Contact, contactChoices, type ContactPicker, type ContactRow } from "./Contact.ts"

const { t } = labels(phoneInputLabels)
export const phoneItems = <M>(h: LabelOwner, props: PhoneInputProps, model: Parameters<typeof shownOf>[1], picker: ContactPicker<M>, send: (msg: typeof Msg.Type) => M) => {
	const { country, text } = shownOf(props, model)
	const locale = props.locale ?? localeRead(h)?.locale
	const name = t(h, "phoneInput.countryCallingCodeName", { name: countryName(country.code, locale), dial: country.dial })
	const label = props.label ?? "Phone number"
	const disabled = !!props.disabled
	if (!disabled && picker.field === "country") return { label, items: contactChoices(picker, name,
		offered(props).map(({ code, dial }) => ({ value: code, label: `${countryName(code, locale)} +${dial}` })), country.code, (code) => send(Msg.PickedCountry({ code }))) }
	const items: ContactRow<M>[] = [
		{ id: "country", x: 0, y: 0, label: name, disabled, activate: () => picker.edit("country", "") },
		{ id: "phone", x: 0, y: 1, label, control: true, value: text, disabled,
			placeholder: formatPhone("1234567890123".slice(0, Math.max(...country.lengths)), country),
			error: props.field?.["aria-invalid"] === "true" ? `Check ${label.toLowerCase()}.` : undefined,
			onChange: (text: string) => send(Msg.UpdatedText({ text })), onSubmit: send(Msg.LeftField()) },
	]
	return { label, items }
}
export const PhoneInput = Contact
