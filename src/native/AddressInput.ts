import * as Native from "@effect/ui-native/Native"
import { AddressInputLogic, AddressInputMessage as Msg, type Field, addressFormats, formatOf, formatAddress, postalProblem } from "../AddressInput.core.ts"
import { countryName, flagOf } from "../domain/Region.ts"
import { addressInputLabels } from "../locale/en/addressInput.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { Button } from "./Button.ts"
import { Combobox } from "./Picker.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { Address, AddressSuggestion, AddressInputEvents, AddressInputProps, formatAddress, isComplete, postalProblem } from "../AddressInput.core.ts"

const { t } = labels(addressInputLabels)
const option = (value: string, label: string, text = "") => ({ value, label, glyph: { _tag: "Text" as const, text } })

/** Country-specific field order, lookup supplied by the app, and a preview of the postal label. */
export const addressEditor = (picker: typeof Combobox, input: typeof TextField, button: typeof Button) => Native.component(AddressInputLogic).make({
	view: (h, model) => {
		const props = h.props
		const a = props.value
		const format = formatOf(a.country)
		const locale = props.locale ?? localeRead(h)?.locale
		const theme = themeOf(h)
		const id = props.id ?? "address"
		const codes = props.countries ?? Object.keys(addressFormats).sort((a, b) => countryName(a, locale).localeCompare(countryName(b, locale), locale))
		const countries = [...new Set(codes.includes(a.country) ? codes : [a.country, ...codes])]
		const lines = formatAddress(a, countryName(a.country, locale))
		const field = (key: Field) => {
			if (key === "line1") {
				const matches = props.suggestions ?? []
				return h.view.key(key).style({ gap: theme.space.xs }).children(
					input(h, {
						testID: `${id}-${key}`, value: a.line1, label: t(h, "addressInput.address"),
						placeholder: a.country === "JP" ? t(h, "addressInput.blockAndBuilding") : t(h, "addressInput.streetAndNumber"),
						onChange: (text) => Msg.ChangedLine1({ text }),
					}),
					props.looking ? h.text.prop("role", "status").prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted }).children("Looking up addresses…")
						: matches.map(({ label, id }) => button(h, { label, size: "sm", emphasis: "soft", onPress: Msg.PickedSuggestion({ id }) }).key(id)),
					!props.looking && props.suggestions !== undefined && !matches.length && a.line1.trim().length >= 3 &&
						h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted }).children(t(h, "addressInput.noAddressesFoundKeep")),
				)
			}
			const label = key === "line2" ? "Apartment, suite, floor" : format[key]
			if (label === null) return null
			if (key === "region" && format.regions) {
				const empty = option("", t(h, "addressInput.chooseAText", { text: label.toLocaleLowerCase() }))
				return picker(h, {
					key: `${key}-${a.country}`,
					props: { name: label, options: [empty, ...format.regions.map(([code, name]) => option(code, name))], selected: a.region, empty },
					onEmit: { RequestedChange: ({ value }) => Msg.UpdatedField({ field: key, text: value }) },
				})
			}
			const postal = key === "postal"
			const error = !model.left.includes(key) ? undefined : postal ? postalProblem(a) ?? undefined : key === "city" && !a.city.trim() ? `Enter a ${label.toLocaleLowerCase()}.` : undefined
			return input(h, {
				key, label, testID: `${id}-${key}`, value: a[key], error, optional: key === "line2",
				placeholder: postal ? format.example : undefined, autoCorrect: !postal,
				autoCapitalize: postal ? format.upper ? "characters" : "none" : "words",
				keyboard: postal && format.example && /^\d+$/u.test(format.example) ? "numeric" : "default",
				onBlur: Msg.LeftField({ field: key }), onChange: (text) => Msg.UpdatedField({ field: key, text }),
			})
		}
		return h.view.prop("testID", id).style({ gap: theme.space.md }).children(
			h.text.style({ ...theme.type.section, color: theme.color.fg }).prop("role", "heading").children(props.label),
			picker(h, {
				key: "country",
				props: { name: "Country or region", selected: a.country, empty: option("", "Choose a country"), options: countries.map((code) => option(code, countryName(code, locale), flagOf(code))) },
				onEmit: { RequestedChange: ({ value }) => Msg.PickedCountry({ country: value }) },
			}),
			format.order.map(field),
			lines.length >= 2 && h.view.style({ padding: theme.space.md, gap: theme.space.xs, borderRadius: theme.corner.control, backgroundColor: theme.color.raised }).children(
				h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(t(h, "addressInput.onTheLabel")),
				h.text.style({ ...theme.type.body, color: theme.color.fg }).prop("testID", `${id}-preview`).children(lines.join("\n")),
			),
		)
	},
})

export const AddressInput = addressEditor(Combobox, TextField, Button)
