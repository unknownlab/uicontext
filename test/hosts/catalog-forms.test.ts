import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Layer, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, Scene, Story, TestHost } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { AddressInput, AddressInputEvents, type Address } from "../../src/native/AddressInput.ts"
import { AddressInputMessage as AddressMsg } from "../../src/AddressInput.core.ts"
import { PhoneInput, PhoneInputEvents } from "../../src/native/PhoneInput.ts"
import { MultiSelect, MultiSelectEvents } from "../../src/native/MultiSelect.ts"
import { MultiSelectMessage, nextSelected } from "../../src/MultiSelect.core.ts"
import { TimeZonePicker, TimeZonePickerEvents } from "../../src/native/TimeZonePicker.ts"
import { DateTimePicker, DateTimePickerEvents } from "../../src/native/DateTimePicker.ts"
import { DateTimePickerMessage as DateMsg, dateTimeFields, resolveDateTime } from "../../src/DateTimePicker.core.ts"
import { FormField, make } from "../../src/native/Form.ts"
import { DesktopFormField } from "../../src/native/desktop/Form.ts"
import { LocaleProvider, localeSource, type LocaleOptions } from "../../src/native/Locale.ts"
import type { LocaleProvider as WebLocale } from "../../src/Locale.ts"
import { directionSource } from "../../src/direction/key.ts"
import { ar } from "../../src/locale/ar.ts"
import { de } from "../../src/locale/de.ts"
import { es } from "../../src/locale/es.ts"
import { fr } from "../../src/locale/fr.ts"
import { ja } from "../../src/locale/ja.ts"
import { PasswordInput, type PasswordInputOptions } from "../../src/native/PasswordInput.ts"
import type { PasswordInputOptions as WebPassword } from "../../src/PasswordInput.ts"
import { type Accepts, parity, role } from "./native.ts"

parity<Accepts<LocaleOptions<never>, Parameters<typeof WebLocale<never>>[1]>>(true)
// Native takes the field's accessible name directly. The Web control uses HTML input attributes,
// an element ref and a password-manager hint not exposed by the Fabric input.
parity<Accepts<Omit<PasswordInputOptions<never>, "label">, Omit<WebPassword<never>, "field" | "name" | "ref" | "autocomplete">>>(true)

const press = { x: 0, y: 0 }
const options = [{ label: "José", value: "a", description: "Lisboa" }, { label: "Aki", value: "b" }, { label: "Reserved", value: "c", disabled: true }]
const multi = { label: "Team", options, selected: ["a"], max: 1 }
const now = "2026-03-08T01:00:00Z"
const meeting = { now, value: null, label: "Meet", timeZone: "America/New_York", localZone: "UTC", zonePicker: true, hour12: false, locale: "en-US" }

const Contact = make(Schema.Struct({ phone: Schema.String }))
const Form = Native.component({
	props: Schema.Struct({ pending: Schema.optional(Schema.Boolean), checking: Schema.optional(Schema.Boolean) }),
	name: "CatalogForm", model: Schema.Struct({ selected: Schema.Array(Schema.String), phone: Schema.String, zone: Schema.String, shown: Schema.Boolean, secret: Schema.String }),
	message: UiSchema.TaggedEnum({ Selected: { selected: Schema.Array(Schema.String) }, Phone: { phone: Schema.String }, Zone: { zone: Schema.String }, Reveal: {}, Typed: { secret: Schema.String } }),
	reads: { locale: localeSource, direction: directionSource },
}).make({
	init: () => ({ selected: ["a"], phone: "", zone: "UTC", shown: false, secret: "" }),
	update: {
		Selected: ($, { selected }) => $.evolve({ selected }), Phone: ($, { phone }) => $.evolve({ phone }), Zone: ($, { zone }) => $.evolve({ zone }),
		Reveal: ($) => $.evolve({ shown: !$.model.shown }), Typed: ($, { secret }) => $.evolve({ secret }),
	},
	view: (h, m) => h.view.children(
		h.text.prop("testID", "resolved").children(`${h.reads.locale?.locale} ${h.reads.direction} ${h.reads.locale?.currency} ${h.reads.locale?.timeZone}`),
		...[FormField, DesktopFormField].map((draw, index) => draw(h, {
			form: `contact${index}`, label: "Tel", pending: h.props.pending,
			field: { ...Contact.validate(Contact.init({ phone: m.phone })).field("phone"), checking: !!h.props.checking },
			onSubmit: { _tag: "Phone" as const, phone: "submitted" },
			onChange: (phone: string) => ({ _tag: "Phone" as const, phone }),
		})),
		MultiSelect(h, { props: { ...multi, selected: m.selected }, onEmit: { RequestedChange: ({ selected }) => ({ _tag: "Selected", selected }) } }),
		PhoneInput(h, { props: { label: "Mobile", value: m.phone, country: "US", countries: ["GB", "US"] }, onEmit: { RequestedChange: ({ value }) => ({ _tag: "Phone", phone: value }) } }),
		TimeZonePicker(h, { props: { value: m.zone, now, label: "Zone", localZone: "UTC" }, onEmit: { RequestedChange: ({ value }) => ({ _tag: "Zone", zone: value }) } }),
		PasswordInput(h, { label: "Password", value: m.secret, shown: m.shown, testID: "password", onInput: (secret) => ({ _tag: "Typed", secret }), onToggleShown: { _tag: "Reveal" } }),
	),
})

const Localized = Native.component({
	name: "CatalogLanguages", props: Schema.Struct({ locale: Schema.String, labels: Schema.Record(Schema.String, Schema.String) }),
	message: Schema.Never, model: Schema.Null,
}).make({
	init: () => null, update: () => null,
	view: (h) => LocaleProvider(h, { props: { ...h.props, currency: "EUR", timeZone: "Europe/Paris" }, view: (locale) => h.view.style({ direction: locale.direction }).children(Form(h, { props: {} })) }),
})

for (const os of ["ios", "android"] as const) {
	it(`${os}: live filtering, limit refusal, chip removal, phone paste, zone picker and secret visibility`, () => Effect.gen(function*() {
		const p = yield* Play.make(Form, {})
		yield* p.fire(role("button", { name: /^Team:/u }), "press", press)
		yield* p.fire(Locator.testId("multi-search"), "input", { value: "jose" })
		yield* p.expect(role("checkbox", { name: "José", checked: true })).toExist()
		yield* p.expect(role("checkbox", { name: "Aki" })).toBeAbsent()
		yield* p.fire(Locator.testId("multi-search"), "input", { value: "aki" })
		yield* p.fire(role("checkbox", { name: "Aki" }), "press", press)
		yield* p.expect(Locator.text("You can pick 1 at most. Remove one first.")).toExist()
		yield* p.fire(Locator.tag("modal"), "requestClose", {})
		yield* p.fire(role("button", { name: "Remove José" }), "press", press)
		yield* p.fire(role("button", { name: /^Team:/u }), "press", press)
		yield* p.fire(role("checkbox", { name: "Aki" }), "press", press)
		yield* p.expect(role("checkbox", { name: "Aki", checked: true })).toExist()
		yield* p.fire(Locator.tag("modal"), "requestClose", {})
		yield* p.fire(Locator.testId("phone"), "input", { value: "+44 7700 900123" })
		expect(p.root.model()).toMatchObject({ phone: "+447700900123", selected: ["b"] })
		yield* p.fire(Locator.testId("time-zone"), "press", press)
		yield* p.fire(Locator.testId("time-zone-search"), "input", { value: "berlin" })
		yield* p.fire(Locator.testId("time-zone:Europe/Berlin"), "press", press)
		expect(p.root.model()).toMatchObject({ zone: "Europe/Berlin" })
		const field = Locator.testId("password")
		yield* p.fire(field, "input", { value: "not-a-real-password" })
		expect(p.root.get(field).props).toMatchObject({ secureTextEntry: true, autoCorrect: false })
		yield* p.fire(role("button", { name: "Show password" }), "press", press)
		expect(p.root.get(field).props).toMatchObject({ secureTextEntry: false, autoCorrect: false, value: "not-a-real-password" })
		yield* p.fire(role("button", { name: "Hide password" }), "press", press)
		expect(p.root.get(field).props?.secureTextEntry).toBe(true)
	}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer(os))), Effect.runPromise))
}

it("keeps drafts editable during checks but locks both editors while saving", () => Effect.gen(function*() {
	const p = yield* Play.make(Form, {})
	yield* p.fire(Locator.testId("contact1-phone"), "input", { value: "+49" })
	for (const [pending, checking] of [[false, true], [true, false], [false, false]] as const) {
		p.root.setProps({ pending, checking })
		yield* TestHost.settle
		for (const id of ["contact0-phone", "contact1-phone"]) {
			const node = p.root.get(Locator.testId(id))
			expect(node.props).toMatchObject({ editable: !pending, value: "+49" })
			if (!("handlers" in node)) throw new Error(`Missing input: ${id}`)
			expect(!!node.handlers.input).toBe(!pending)
			expect(!!node.handlers.submit).toBe(!pending && !checking)
		}
	}
}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer("android"))), Effect.runPromise))

it("updates the provider, direction and actual control names with each installed dictionary", () => Effect.gen(function*() {
	const p = yield* Play.make(Localized, { locale: "de", labels: de })
	yield* p.fire(Locator.testId("contact0-phone"), "input", { value: "+49" })
	for (const [locale, labels] of [["de", de], ["ar", ar], ["es", es], ["fr", fr], ["ja", ja]] as const) {
		p.root.setProps({ locale, labels })
		yield* TestHost.settle
		yield* p.expect(role("button", { name: labels["passwordInput.show"] })).toExist()
		for (const id of ["contact0-phone", "contact1-phone"]) {
			expect(p.root.get(Locator.testId(id)).props).toMatchObject({
				accessibilityLabel: labels["formControls.requiredLabel"].replace("{label}", "Tel"), value: "+49",
			})
		}
		expect(Locator.textOf(p.root.get(Locator.testId("resolved")))).toBe(`${locale} ${locale === "ar" ? "rtl" : "ltr"} EUR Europe/Paris`)
	}
}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer("ios"))), Effect.runPromise))

describe("controlled forms", () => {
	it("keeps rejected phone changes out of the field and formats accepted typing on blur", () => {
		const s = Scene.start(PhoneInput, { value: "+447700900123", country: "GB" })
		const field = Locator.testId("phone")
		s.fire(field, "input", { value: "07700900124" }).emitted(PhoneInputEvents.RequestedChange({ value: "+447700900124", country: "GB", valid: true }))
		expect(s.get(field).props?.value).toBe("7700 900123")
		s.fire(field, "input", { value: "07700900123" }).emitted(PhoneInputEvents.RequestedChange({ value: "+447700900123", country: "GB", valid: true }))
		expect(s.get(field).props?.value).toBe("07700900123")
		s.fire(field, "blur")
		expect(s.get(field).props?.value).toBe("7700 900123")
	})
	it("asks for suggestions, accepts one address atomically, and normalizes a postcode on blur", () => {
		const value: Address = { country: "GB", line1: "1 Road", line2: "", region: "", city: "London", postal: "sw1a 1aa" }
		const address = { ...value, line1: "2 Road", postal: "SW1A 1AA" }
		const s = Scene.start(AddressInput, { label: "Shipping", value, suggestions: [{ id: "2", label: "Second address", address }] })
		s.fire(Locator.testId("address-line1"), "input", { value: "123" }).emitted(AddressInputEvents.RequestedChange({ value: { ...value, line1: "123" }, complete: true }), AddressInputEvents.RequestedSuggestions({ query: "123", country: "GB" }))
		s.fire(role("button", { name: "Second address" }), "press", press).emitted(AddressInputEvents.RequestedChange({ value: address, complete: true }))
		s.fire(Locator.testId("address-postal"), "blur").emitted(AddressInputEvents.RequestedChange({ value: { ...value, postal: "SW1A 1AA" }, complete: true }))
		expect(Locator.textOf(s.get(Locator.testId("address-preview")))).toContain("London")
	})
	it("chooses address IDs, not duplicate labels, and ignores stale or disallowed results", () => {
		const value = { country: "GB", line1: "1 Road", line2: "", region: "", city: "London", postal: "SW1A 1AA" }
		const address = { ...value, line1: "2 Road" }
		const props = { label: "Delivery", countries: ["GB"], value, suggestions: [{ id: "a", label: "Road", address: value }, { id: "b", label: "Road", address }] }
		const s = Story.start(AddressInput, props)
		s.send(AddressMsg.PickedSuggestion({ id: "b" })).emitted(AddressInputEvents.RequestedChange({ value: address, complete: true }))
		s.send(AddressMsg.ChangedLine1({ text: "Road" })).emitted(AddressInputEvents.RequestedChange({ value: { ...value, line1: "Road" }, complete: true }), AddressInputEvents.RequestedSuggestions({ query: "Road", country: "GB" }))
		s.send(AddressMsg.PickedCountry({ country: "US" }))
		expect(s.current.emitted).toEqual([])
		for (const next of [{ suggestions: [] }, { countries: ["DE"] }, { looking: true }]) {
			s.props({ ...props, ...next }).send(AddressMsg.PickedSuggestion({ id: "b" }))
			expect(s.current.emitted).toEqual([])
		}
		s.props({ ...props, value: { ...value, postal: " SW1A 1AA " } }).send(AddressMsg.LeftField({ field: "postal" })).emitted(AddressInputEvents.RequestedChange({ value, complete: true }))
	})
	it("rejects invalid and newly unavailable drafts and prefers a controlled owner update", () => {
		const props = { ...meeting, timeZone: "UTC", min: "2026-03-01", max: "2026-03-31", unavailable: { dates: ["2026-03-10"] } }
		const s = Story.start(DateTimePicker, props)
		for (const value of ["2026-02-29", "2026-02-28", "2026-04-01", "2026-03-10"]) {
			s.send(DateMsg.PickedDate({ value }))
			expect(s.current.model.date).toBeNull()
		}
		s.send(DateMsg.PickedDate({ value: "2026-03-08" })).send(DateMsg.PickedTime({ value: "24:50" }))
		expect(s.current.emitted).toEqual([])
		s.props({ ...props, min: "2026-03-09" }).send(DateMsg.PickedTime({ value: "12:30" }))
		expect(s.current.emitted).toEqual([])
		s.props({ ...props, value: "2026-03-20T08:30" }).send(DateMsg.PickedDate({ value: "2026-03-21" })).emitted(DateTimePickerEvents.RequestedChange({ value: "2026-03-21T08:30", instant: "2026-03-21T08:30:00.000Z", timeZone: "UTC" }))
	})
	it("normalizes duplicate, unknown and disabled options and refuses stale picks", () => {
		expect(nextSelected(multi, ["b", "b", "missing", "c"])).toEqual({ selected: ["b"], error: null })
		const s = Story.start(MultiSelect, { ...multi, disabled: true })
		s.send(MultiSelectMessage.Picked({ selected: ["b"] }))
		expect(s.current.emitted).toEqual([])
		s.props(multi).send(MultiSelectMessage.Picked({ selected: [] })).emitted(MultiSelectEvents.RequestedChange({ selected: [] }))
	})
	it("keeps the first half when a zone changes; resolves gaps, folds and clearing", () => {
		const s = Story.start(DateTimePicker, { ...meeting, timeZone: "UTC" })
		s.send(DateMsg.PickedDate({ value: "2026-03-08" }))
		s.send(DateMsg.PickedZone({ value: meeting.timeZone })).emitted(DateTimePickerEvents.RequestedChange({ value: null, timeZone: meeting.timeZone, instant: null }))
		s.props(meeting).send(DateMsg.PickedTime({ value: "02:30" })).emitted(DateTimePickerEvents.RequestedChange({ value: "2026-03-08T03:30", timeZone: meeting.timeZone, instant: "2026-03-08T07:30:00.000Z" }))
		const chosen = { ...meeting, value: "2026-03-08T03:30" }
		s.props(chosen)
		expect(dateTimeFields({}, chosen, s.current.model).notes.some((note) => note.warn)).toBe(true)
		s.send(DateMsg.PickedTime({ value: null })).emitted(DateTimePickerEvents.RequestedChange({ value: null, timeZone: meeting.timeZone, instant: null }))
		expect(resolveDateTime("2026-11-01", "01:30", meeting.timeZone)).toMatchObject({ repeated: true, instant: "2026-11-01T05:30:00.000Z" })
	})
	it("never emits a change from locked date or zone controls", () => {
		const s = Story.start(DateTimePicker, { ...meeting, readOnly: true })
		s.send(DateMsg.PickedZone({ value: "UTC" }))
		expect(s.current.emitted).toEqual([])
		const tz = Story.start(TimeZonePicker, { now, label: "Zone", value: "UTC", disabled: true })
		tz.send({ _tag: "Pick", value: "Europe/Berlin" })
		expect(tz.current.emitted).toEqual([])
		tz.props({ now, label: "Zone", value: "UTC" }).send({ _tag: "Open" }).send({ _tag: "Pick", value: "Europe/Berlin" }).emitted(TimeZonePickerEvents.RequestedChange({ value: "Europe/Berlin" }))
	})
})
