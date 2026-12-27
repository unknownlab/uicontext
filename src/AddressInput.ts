import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Autocomplete } from "./Autocomplete.ts"
import { Input, Select } from "./FormControls.ts"
import { countryName, flagOf } from "./domain/Region.ts"
import { sx } from "./Sx.ts"
import { color, corner, font, leading, space, stroke, weight } from "./tokens.stylex.ts"
import { labels, localeOf } from "./Locale.ts"
import { addressInputLabels } from "./locale/en/addressInput.ts"
import { AddressInputLogic, AddressInputMessage, type Field, addressFormats, formatOf, postalProblem, formatAddress } from "./AddressInput.core.ts"

export { Address, AddressSuggestion, addressFormats, formatAddress, isComplete, postalProblem, AddressInputProps, AddressInputEvents, AddressInputLogic } from "./AddressInput.core.ts"

const { t } = labels(addressInputLabels)

// AddressInput: a postal address that fits the country it's in: checkout, shipping, billing, a
// company's registered office. Pick the country and the fields change to match: ZIP code and state
// in the United States, postcode and no state in the United Kingdom, province and postal code in
// Canada, prefecture first in Japan. States and provinces are a list; postcodes are checked
// against the country's pattern when the field is left, with an example of what fits. Type in the
// first line and the app can look addresses up (`suggestions`, from `RequestedSuggestions`); picking
// one fills every field. Underneath, the address as it will be printed on a label.
//
//   AddressInput(h, { props: { label: "Shipping address", value: model.address, suggestions: model.found },
//     onEmit: { RequestedChange: ({ value, complete }) => Msg.ChangedAddress({ value, complete }),
//       RequestedSuggestions: ({ query, country }) => Msg.LookUp({ query, country }) } })
//
// `addressFormats`, `postalProblem` and `formatAddress` work alone, on a server too.

const styles = stylex.create({
	root: { display: "grid", gap: space.md, minInlineSize: 0, margin: 0, padding: 0, borderWidth: 0, containerType: "inline-size", inlineSize: "100%" },
	legend: { padding: 0, marginBlockEnd: space.sm, fontSize: font.sm, fontWeight: weight.semibold, color: color.fg },
	grid: {
		display: "grid",
		gridTemplateColumns: { default: "repeat(6, minmax(0, 1fr))", "@container (max-width: 420px)": "minmax(0, 1fr)" },
		gap: space.md,
	},
	field: { display: "grid", gap: space.sm, minInlineSize: 0, gridColumn: { default: "span 6", "@container (max-width: 420px)": "auto" } },
	half: { gridColumn: { default: "span 3", "@container (max-width: 420px)": "auto" } },
	third: { gridColumn: { default: "span 2", "@container (max-width: 420px)": "auto" } },
	label: { fontSize: font.sm, fontWeight: weight.medium, color: color.fg },
	optional: { fontWeight: weight.regular, color: color.muted },
	error: { margin: 0, fontSize: font.xs, color: color.danger },
	preview: {
		display: "grid",
		gap: space.xxs,
		margin: 0,
		paddingBlock: space.sm,
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "dashed",
		borderColor: color.line,
		borderRadius: corner.control,
		fontSize: font.sm,
		color: color.fg,
	},
	printed: { fontStyle: "normal", lineHeight: leading.body },
	previewHead: { fontSize: font.xs, fontWeight: weight.medium, color: color.muted },
})

const autofill: Record<Field, string> = { line1: "address-line1", line2: "address-line2", city: "address-level2", region: "address-level1", postal: "postal-code" }

/** A postal address whose fields, names, lists and postcode check follow the country, with lookups and a printed preview. */
export const AddressInput = /* @__PURE__ */ Html.component(AddressInputLogic).make({
	view: (h, model) => {
		const props = h.props
		const base = props.id ?? "address"
		const locale = localeOf(h, props.locale)
		const a = props.value
		const f = formatOf(a.country)
		const codes = props.countries ?? Object.keys(addressFormats)
		const offered = codes.includes(a.country) ? codes : [a.country, ...codes]
		const sortedRest = (list: ReadonlyArray<string>) => [...list].sort((x, y) => countryName(x, locale).localeCompare(countryName(y, locale), locale))
		// the app's order is kept; with no list given, countries sort by name
		const countries = props.countries === undefined ? sortedRest(offered) : offered
		const postal = model.left.includes("postal") ? postalProblem(a) : null
		const cityMissing = model.left.includes("city") && a.city.trim() === ""
		const lines = formatAddress(a, countryName(a.country, locale))
		const id = (k: string) => `${base}-${k}`
		const label = (k: Field | "country", text: string, optional = false) =>
			h.label.attrs({ for: id(k), ...sx(styles.label) }).children(text, optional ? h.span.attrs(sx(styles.optional)).children(t(h, "addressInput.optional")) : null)
		// street lines run full width; the rest share a row, three to a row with a region, two without
		const width = (k: Field) => (k === "line1" || k === "line2" ? null : f.region !== null ? styles.third : styles.half)
		const field = (k: Field) => {
			if (k === "line1") {
				return h.div.key(k).attrs(sx(styles.field)).children(
					Autocomplete(h, {
						key: `line1-${a.country}`,
						props: {
							label: t(h, "addressInput.address"),
							value: a.line1,
							suggestions: (props.suggestions ?? []).map((s) => ({ value: s.id, label: s.label })),
							remote: true,
							loading: props.looking === true,
							placeholder: a.country === "JP" ? t(h, "addressInput.blockAndBuilding") : t(h, "addressInput.streetAndNumber"),
							autocomplete: autofill.line1,
							empty: t(h, "addressInput.noAddressesFoundKeep"),
						},
						onEmit: { RequestedChange: ({ value }) => AddressInputMessage.ChangedLine1({ text: value }) },
					}),
				)
			}
			if (k === "region" && f.region === null) return null
			if (k === "postal" && f.postal === null) return null
			const text = k === "line2" ? "Apartment, suite, floor" : k === "city" ? f.city : k === "region" ? f.region! : f.postal!
			const problem = k === "postal" ? postal : k === "city" && cityMissing ? `Enter a ${f.city.toLocaleLowerCase()}.` : null
			const control = k === "region" && f.regions !== undefined
				? Select(h)
					.attrs({ id: id(k), autocomplete: autofill.region })
					.value(a.region)
					.on("change", ({ value }) => AddressInputMessage.UpdatedField({ field: "region", text: value }))
					.children(
						h.option.attrs({ value: "" }).children(t(h, "addressInput.chooseAText", { text: text.toLocaleLowerCase() })),
						f.regions.map(([code, name]) => h.option.key(code).attrs({ value: code }).children(name)),
					)
				: Input(h)
					.attrs({
						id: id(k),
						type: "text",
						autocomplete: autofill[k],
						...(k === "postal" ? { inputmode: f.example !== undefined && /^[\d -]+$/.test(f.example) ? "numeric" : "text", autocapitalize: f.upper === true ? "characters" : "off", spellcheck: "false" } : {}),
						"aria-invalid": problem === null ? undefined : "true",
						"aria-describedby": problem === null ? undefined : id(`${k}-error`),
					})
					.value(a[k])
					.on("input", ({ value }) => AddressInputMessage.UpdatedField({ field: k, text: value }))
					.on("blur", AddressInputMessage.LeftField({ field: k }))
			return h.div.key(k).attrs(sx(styles.field, width(k))).children(
				label(k, text, k === "line2"),
				control,
				problem === null ? null : h.p.attrs({ id: id(`${k}-error`), ...sx(styles.error) }).children(problem),
			)
		}
		return h.fieldset.attrs(sx(styles.root)).children(
			h.legend.attrs(sx(styles.legend)).children(props.label),
			h.div.attrs(sx(styles.grid)).children(
				h.div.attrs(sx(styles.field)).children(
					label("country", "Country or region"),
					Select(h)
						.attrs({ id: id("country"), autocomplete: "country" })
						.value(a.country)
						.on("change", ({ value }) => AddressInputMessage.PickedCountry({ country: value }))
						.children(countries.map((c) => h.option.key(c).attrs({ value: c }).children(`${flagOf(c)}  ${countryName(c, locale)}`))),
				),
				f.order.map(field),
			),
			lines.length < 2
				? null
				: h.div.attrs(sx(styles.preview)).children(
					h.span.attrs(sx(styles.previewHead)).children(t(h, "addressInput.onTheLabel")),
					h.address.attrs(sx(styles.printed)).children(lines.flatMap((l, i) => (i === 0 ? [l] : [h.br.key(`b${i}`), l]))),
				),
		)
	},
})
