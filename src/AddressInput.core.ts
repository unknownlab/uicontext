import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

export const Address = /* @__PURE__ */ Schema.Struct({
	/** "US", "GB": ISO 3166 codes. */
	country: Schema.String,
	line1: Schema.String,
	line2: Schema.String,
	city: Schema.String,
	/** A state, province, county or prefecture; a code where the country has a list ("CA", "ON"). */
	region: Schema.String,
	postal: Schema.String,
})
export type Address = typeof Address.Type

export const AddressSuggestion = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	/** One line, as the list shows it: "1 Ferry Building, San Francisco, CA". */
	label: Schema.String,
	address: Address,
})
export type AddressSuggestion = typeof AddressSuggestion.Type

export type Field = "line1" | "line2" | "city" | "region" | "postal"

interface AddressFormat {
	/** The fields in the order people fill them in. */
	readonly order: ReadonlyArray<Field>
	readonly city: string
	readonly region: string | null
	/** A list for the region, code and name. */
	readonly regions?: ReadonlyArray<readonly [string, string]> | undefined
	readonly postal: string | null
	readonly pattern?: RegExp | undefined
	readonly example?: string | undefined
	readonly upper?: boolean | undefined
	/** How a label prints it, by field: each line a list of fields joined by spaces. */
	readonly print: ReadonlyArray<ReadonlyArray<Field>>
}

const usStates: ReadonlyArray<readonly [string, string]> = [
	["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"],
	["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"],
	["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
	["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"],
	["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"],
	["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"],
	["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"], ["PR", "Puerto Rico"],
]
const caProvinces: ReadonlyArray<readonly [string, string]> = [
	["AB", "Alberta"], ["BC", "British Columbia"], ["MB", "Manitoba"], ["NB", "New Brunswick"], ["NL", "Newfoundland and Labrador"], ["NS", "Nova Scotia"],
	["NT", "Northwest Territories"], ["NU", "Nunavut"], ["ON", "Ontario"], ["PE", "Prince Edward Island"], ["QC", "Quebec"], ["SK", "Saskatchewan"], ["YT", "Yukon"],
]
const auStates: ReadonlyArray<readonly [string, string]> = [
	["ACT", "Australian Capital Territory"], ["NSW", "New South Wales"], ["NT", "Northern Territory"], ["QLD", "Queensland"], ["SA", "South Australia"], ["TAS", "Tasmania"], ["VIC", "Victoria"], ["WA", "Western Australia"],
]

const europe = (postal: string, pattern: RegExp, example: string): AddressFormat => ({
	order: ["line1", "line2", "postal", "city"], city: "City", region: null, postal, pattern, example, print: [["line1"], ["line2"], ["postal", "city"]],
})

/** How each country writes an address: its fields, their names, and its postcodes. */
export const addressFormats: Readonly<Record<string, AddressFormat>> = {
	US: { order: ["line1", "line2", "city", "region", "postal"], city: "City", region: "State", regions: usStates, postal: "ZIP code", pattern: /^\d{5}(-\d{4})?$/, example: "94107", print: [["line1"], ["line2"], ["city", "region", "postal"]] },
	CA: { order: ["line1", "line2", "city", "region", "postal"], city: "City", region: "Province", regions: caProvinces, postal: "Postal code", pattern: /^[A-Z]\d[A-Z] ?\d[A-Z]\d$/, example: "K1A 0B1", upper: true, print: [["line1"], ["line2"], ["city", "region", "postal"]] },
	GB: { order: ["line1", "line2", "city", "postal"], city: "Town or city", region: null, postal: "Postcode", pattern: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/, example: "SW1A 1AA", upper: true, print: [["line1"], ["line2"], ["city"], ["postal"]] },
	AU: { order: ["line1", "line2", "city", "region", "postal"], city: "Suburb", region: "State", regions: auStates, postal: "Postcode", pattern: /^\d{4}$/, example: "2000", print: [["line1"], ["line2"], ["city", "region", "postal"]] },
	IE: { order: ["line1", "line2", "city", "region", "postal"], city: "Town", region: "County", postal: "Eircode", pattern: /^[A-Z]\d[\dW] ?[A-Z\d]{4}$/, example: "D02 X285", upper: true, print: [["line1"], ["line2"], ["city"], ["region"], ["postal"]] },
	JP: { order: ["postal", "region", "city", "line1", "line2"], city: "City", region: "Prefecture", postal: "Postal code", pattern: /^\d{3}-?\d{4}$/, example: "100-0001", print: [["postal"], ["region", "city"], ["line1"], ["line2"]] },
	DE: europe("Postleitzahl", /^\d{5}$/, "10115"),
	FR: europe("Code postal", /^\d{5}$/, "75001"),
	ES: europe("Código postal", /^\d{5}$/, "28013"),
	IT: europe("CAP", /^\d{5}$/, "00184"),
	NL: { ...europe("Postcode", /^\d{4} ?[A-Z]{2}$/, "1012 AB"), upper: true },
	PT: europe("Código postal", /^\d{4}-\d{3}$/, "1100-148"),
	SE: europe("Postnummer", /^\d{3} ?\d{2}$/, "111 52"),
}

const fallback: AddressFormat = { order: ["line1", "line2", "city", "region", "postal"], city: "City", region: "Region", postal: "Postal code", print: [["line1"], ["line2"], ["city", "region", "postal"]] }
export const formatOf = (country: string) => Object.hasOwn(addressFormats, country) ? addressFormats[country] ?? fallback : fallback

/** What's wrong with a postcode for its country, or null when it fits or the country has none. */
export const postalProblem = (address: Address): string | null => {
	const f = formatOf(address.country)
	const text = address.postal.trim()
	if (f.postal === null || f.pattern === undefined) return null
	if (text === "") return `Enter a ${f.postal.toLocaleLowerCase()}.`
	return f.pattern.test(f.upper === true ? text.toUpperCase() : text) ? null : `That doesn't look like a ${f.postal.toLocaleLowerCase()}. It looks like ${f.example}.`
}

/** Every field the country needs is there and the postcode fits. */
export const isComplete = (address: Address): boolean => {
	const f = formatOf(address.country)
	return address.line1.trim() !== "" && address.city.trim() !== "" && (f.regions === undefined || address.region !== "") && postalProblem(address) === null
}

/** The address as lines for a label, in the country's order, with the country last. */
export const formatAddress = (address: Address, countryName: string): ReadonlyArray<string> => {
	const f = formatOf(address.country)
	const lines = f.print
		.map((fields) => fields.map((k) => (k === "postal" && f.upper === true ? address.postal.toUpperCase() : address[k]).trim()).filter((x) => x !== "").join(" "))
		.filter((line) => line !== "")
	return lines.length === 0 ? [] : [...lines, countryName.toLocaleUpperCase()]
}

export const AddressInputProps = /* @__PURE__ */ Schema.Struct({
	/** What the address is for: "Shipping address". */
	label: Schema.String,
	/** The address; the app keeps it and hears each change. */
	value: Address,
	/** Countries offered, first ones first; every country with a format by default. */
	countries: Schema.optional(Schema.Array(Schema.String)),
	/** Addresses the app found for the first line. */
	suggestions: Schema.optional(Schema.Array(AddressSuggestion)),
	/** The app is looking addresses up. */
	looking: Schema.optional(Schema.Boolean),
	/** Starts the ids inside it, unique on the page; "address" by default. */
	id: Schema.optional(Schema.String),
	/** For country names; the browser's by default. */
	locale: Schema.optional(Schema.String),
})
export type AddressInputProps = typeof AddressInputProps.Type

export const AddressInputEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The address changed; `complete` when it has what its country needs. */
	RequestedChange: { value: Address, complete: Schema.Boolean },
	/** Text in the first line to look up, in the chosen country. */
	RequestedSuggestions: { query: Schema.String, country: Schema.String },
})

export const AddressInputMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PickedCountry: { country: Schema.String },
	ChangedLine1: { text: Schema.String },
	PickedSuggestion: { id: Schema.String },
	UpdatedField: { field: Schema.Literals(["line2", "city", "region", "postal"]), text: Schema.String },
	LeftField: { field: Schema.String },
})

const AddressInputDefinition = /* @__PURE__ */ Component.define({
	name: "AddressInput",
	props: AddressInputProps,
	// the address is the app's: drawn from `value`, changed only by asking
	model: Schema.Struct({
		// fields left at least once: their problems show from then on
		left: Schema.Array(Schema.String),
	}),
	message: AddressInputMessage,
	events: AddressInputEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const AddressInputLogic = AddressInputDefinition.logic({
	init: () => ({ left: [] }),
	update: {
		PickedCountry: ($, { country }) => {
			if ($.props.countries && !$.props.countries.includes(country)) return $.model
			const f = formatOf(country)
			// a region from another country's list doesn't carry over
			const region = f.regions === undefined ? $.props.value.region : f.regions.some(([code]) => code === $.props.value.region) ? $.props.value.region : ""
			const address = { ...$.props.value, country, region }
			return $.emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
		},
		PickedSuggestion: ($, { id }) => {
			const address = $.props.suggestions?.find((item) => item.id === id)?.address
			if (!address || $.props.looking || ($.props.countries && !$.props.countries.includes(address.country))) return $.model
			return $.emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
		},
		ChangedLine1: ($, { text }) => {
			// A free edit isn't a choice between ambiguous addresses. Never fill other fields from
			// an old response while the app is looking up the new text.
			const matches = $.props.looking ? [] : ($.props.suggestions ?? []).filter((s) => s.label === text)
			const picked = matches.length === 1 ? matches[0] : undefined
			if (picked && (!$.props.countries || $.props.countries.includes(picked.address.country))) {
				const address = picked.address
				return $.emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
			}
			const address = { ...$.props.value, line1: text }
			const changed = $.emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
			return text.trim().length < 3 ? changed : changed.emit(AddressInputEvents.RequestedSuggestions({ query: text, country: address.country }))
		},
		UpdatedField: ($, { field, text }) => {
			const address = { ...$.props.value, [field]: text }
			return $.emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
		},
		LeftField: ($, { field }) => {
			const f = formatOf($.props.value.country)
			const left = $.model.left.includes(field) ? $.model.left : [...$.model.left, field]
			// postcodes settle into the country's capitals when left
			if (field !== "postal" || f.upper !== true || $.props.value.postal === $.props.value.postal.toUpperCase().trim()) return $.evolve({ left })
			const address = { ...$.props.value, postal: $.props.value.postal.toUpperCase().trim() }
			return $.evolve({ left }).emit(AddressInputEvents.RequestedChange({ value: address, complete: isComplete(address) }))
		},
	},
})
