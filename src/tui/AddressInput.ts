import { addressFormats, AddressInputMessage as Msg, type AddressInputProps, formatAddress, formatOf, postalProblem } from "../AddressInput.core.ts"
import { countryName } from "../domain/Region.ts"
import { labels, type LabelOwner, localeRead } from "../locale/labels.ts"
import { addressInputLabels } from "../locale/en/addressInput.ts"
import { searchLabels } from "../locale/en/search.ts"
import { Contact, contactChoices, type ContactPicker, type ContactRow } from "./Contact.ts"

const { t } = labels({ ...addressInputLabels, ...searchLabels })
export const addressItems = <M>(h: LabelOwner, props: AddressInputProps, left: readonly string[], picker: ContactPicker<M>, send: (msg: typeof Msg.Type) => M) => {
	const { label, value: a } = props
	const format = formatOf(a.country)
	const locale = props.locale ?? localeRead(h)?.locale
	const country = countryName(a.country, locale)
	if (picker.field === "country") return { label, items: contactChoices(picker, country,
		[...new Set(props.countries ?? Object.keys(addressFormats))].map((value) => ({ value, label: countryName(value, locale) }))
			.sort((a, b) => a.label.localeCompare(b.label, locale)), a.country, (country) => send(Msg.PickedCountry({ country }))) }
	if (picker.field === "region" && format.regions && format.region) return { label, items: contactChoices(picker, format.region,
		[{ value: "", label: "—" }, ...format.regions.map(([value, label]) => ({ value, label }))], a.region,
		(text) => send(Msg.UpdatedField({ field: "region", text }))) }
	const items: ContactRow<M>[] = [{ id: "country", label: country, x: 0, y: 0, activate: () => picker.edit("country", "") }]
	for (const key of format.order) {
		const title = key === "line1" ? t(h, "addressInput.address") : key === "line2" ? "Apartment, suite, floor" : format[key]
		if (title === null) continue
		if (key === "region" && format.regions) {
			const region = format.regions.find(([code]) => code === a.region)?.[1] ?? a.region
			items.push({ id: key, x: 0, y: items.length, label: `${title}: ${region}`, activate: () => picker.edit("region", "") })
			continue
		}
		const error = !left.includes(key) ? undefined : key === "postal" ? postalProblem(a) ?? undefined : key === "city" && !a.city.trim() ? `Enter a ${title.toLowerCase()}.` : undefined
		items.push({ id: key, x: 0, y: items.length, label: title, control: true, value: a[key], error,
			placeholder: key === "postal" ? format.example : undefined, onSubmit: send(Msg.LeftField({ field: key })),
			onChange: (text: string) => send(key === "line1" ? Msg.ChangedLine1({ text }) : Msg.UpdatedField({ field: key, text })) })
		if (key === "line1" && !props.looking && a.line1.trim().length >= 3) for (const { id, label, address } of props.suggestions ?? []) {
			if (props.countries && !props.countries.includes(address.country)) continue
			items.push({ id: `suggest:${id}`, label, x: 0, y: items.length, activate: () => send(Msg.PickedSuggestion({ id })) })
		}
	}
	const preview = props.looking ? t(h, "search.searching") : formatAddress(a, country).join(" · ")
	return { label, items, preview }
}
export const AddressInput = Contact
