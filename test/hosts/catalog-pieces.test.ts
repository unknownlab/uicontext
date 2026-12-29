import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Scene } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { AspectImage, aspectValue, type AspectImageOptions } from "../../src/native/AspectRatio.ts"
import type { AspectImageOptions as WebImage } from "../../src/AspectRatio.ts"
import { ThumbnailTile } from "../../src/native/ThumbnailTile.ts"
import { Banner, type BannerOptions } from "../../src/native/Banner.ts"
import type { BannerOptions as WebBanner } from "../../src/Banner.ts"
import { DateDivider, dayLabel, groupByDay, type DateDividerOptions } from "../../src/native/DateDivider.ts"
import type { DateDividerOptions as WebDay } from "../../src/DateDivider.ts"
import { EmptyNote, type EmptyNoteOptions } from "../../src/native/EmptyNote.ts"
import type { EmptyNoteOptions as WebNote } from "../../src/EmptyNote.ts"
import { GroupHeader, type GroupHeaderOptions } from "../../src/native/GroupHeader.ts"
import type { GroupHeaderOptions as WebHeader } from "../../src/GroupHeader.ts"
import { PersonLabel, type PersonLabelOptions } from "../../src/native/PersonLabel.ts"
import type { PersonLabelOptions as WebPerson } from "../../src/PersonLabel.ts"
import { PromptSuggestions, promptOf, type PromptSuggestionsOptions } from "../../src/native/PromptSuggestions.ts"
import type { PromptSuggestions as WebSuggestions } from "../../src/chat/PromptSuggestions.ts"
import { Rating, RatingDisplay, type RatingOptions, type RatingDisplayOptions } from "../../src/native/Rating.ts"
import type { RatingOptions as WebRating, RatingDisplayOptions as WebScore } from "../../src/Rating.ts"
import { RepeatingFields, type RepeatingFieldsOptions } from "../../src/native/RepeatingFields.ts"
import type { RepeatingFieldsOptions as WebRows } from "../../src/forms/RepeatingFields.ts"
import { ShowMore, type ShowMoreOptions } from "../../src/native/ShowMore.ts"
import type { ShowMoreOptions as WebMore } from "../../src/ShowMore.ts"
import { SparkBars, barHeights, type SparkBarsOptions } from "../../src/native/SparkBars.ts"
import type { SparkBarsOptions as WebBars } from "../../src/charts/SparkBars.ts"
import { SwatchPicker, type SwatchPickerOptions } from "../../src/native/SwatchPicker.ts"
import type { SwatchPickerOptions as WebSwatches } from "../../src/SwatchPicker.ts"
import { Button } from "../../src/native/Button.ts"
import { type Accepts, parity, role } from "./native.ts"

// Native image loading is controlled by Image, not HTML's loading hint. The list owns sticky
// positioning. Navigation and slots take app messages and native children instead of hrefs/HTML.
parity<Accepts<AspectImageOptions, Omit<WebImage, "loading" | "style">>>(true)
parity<Accepts<BannerOptions<never>, Omit<WebBanner<never>, "style" | "body" | "action">>>(true)
parity<Accepts<DateDividerOptions, Omit<WebDay, "style" | "sticky">>>(true)
parity<Accepts<EmptyNoteOptions<never>, Omit<WebNote<never>, "style" | "action" | "icon">>>(true)
parity<Accepts<GroupHeaderOptions<never>, Omit<WebHeader<never>, "style" | "end" | "sticky" | "level" | "headingLevel" | "controls">>>(true)
parity<Accepts<PersonLabelOptions<never>, Omit<WebPerson, "style" | "href">>>(true)
parity<Accepts<PromptSuggestionsOptions<never>, Parameters<typeof WebSuggestions<never>>[1]>>(true)
parity<Accepts<RatingOptions<never>, Omit<WebRating<never>, "style" | "name">>>(true)
parity<Accepts<RatingDisplayOptions, Omit<WebScore, "style">>>(true)
// A native row is a labelled card, not a row of CSS grid columns.
type Row = { readonly id: string }
parity<Accepts<Omit<RepeatingFieldsOptions<never, Row>, "row">, Omit<WebRows<never, Row, never>, "row" | "footer" | "headings" | "columns" | "style">>>(true)
parity<Accepts<ShowMoreOptions<never>, Omit<WebMore<never>, "style">>>(true)
parity<Accepts<SparkBarsOptions, Omit<WebBars, "style">>>(true)
parity<Accepts<SwatchPickerOptions<never>, Omit<WebSwatches<never>, "style" | "name">>>(true)

const Msg = UiSchema.TaggedEnum({ Action: { id: Schema.String } })
const act = (id: string) => Msg.Action({ id })
const Sample = Native.component({
	name: "CatalogPieces", message: Msg, model: Schema.String,
	props: Schema.Struct({ loading: Schema.Boolean, shown: Schema.Int }),
}).make({
	init: () => "", update: { Action: (_, { id }) => id },
	view: (h, result) => h.view.children(
		h.text.prop("testID", "result").children(result),
		Banner(h, { title: "Connection lost", tone: "danger", body: "Check network", action: { label: "Retry", onPress: act("retry") }, onDismiss: act("hide") }),
		EmptyNote(h, { text: "No saved drafts", action: { label: "Create", onPress: act("create") }, framed: true }),
		GroupHeader(h, { title: "Feedback", count: 2, open: false, onToggle: act("expand"), end: Button(h, { label: "Add item", onPress: act("add") }) }),
		PersonLabel(h, { person: { id: "a", name: "Ada", presence: "active" }, meta: "Editor", onPress: act("person") }),
		DateDivider(h, { label: "Yesterday", align: "start" }),
		AspectImage(h, { ratio: "16 / 9", alt: "Missing photo" }),
		ThumbnailTile(h, { name: "Quarterly report.pdf", meta: "2.5 MB", onPress: act("report") }),
		Rating(h, { label: "Score", value: 2, clearable: true, words: ["Poor", "Fair"], onChange: (value) => act(`score:${value}`) }),
		RatingDisplay(h, { value: 4.5, count: 1284, locale: "en-US" }),
		SwatchPicker(h, { label: "Accent", value: "#123", swatches: [{ value: "#123", name: "Ink" }, { value: "#fff", name: "Snow" }], none: "No color", onChange: (value) => act(`ink:${value}`) }),
		PromptSuggestions(h, { suggestions: [{ id: "a", title: "Review", detail: "my changes" }], onSelect: (prompt) => act(promptOf(prompt)) }),
		SparkBars(h, { label: "Sales", values: [1, null, 3, -2, null], locale: "en-US" }),
		ShowMore(h, { noun: "row", total: 14, shown: h.props.shown, loading: h.props.loading, step: 10, onMore: act("more") }),
		RepeatingFields(h, { id: "rows", legend: "People", noun: "person", rows: [{ id: "a" }, { id: "b" }], min: 1, max: 2,
			row: (row) => h.text.children(row.id), onRemove: (id) => act(`remove:${id}`), onAdd: act("new"), onMove: (id, index) => act(`${id}->${index}`) }),
	),
})

const start = () => Scene.start(Sample, { shown: 10, loading: false })

it("names the thumbnail with its visible type, intact filename and metadata in reading order", () => {
	const s = start()
	s.expect(role("button", { name: "pdf Quarterly report.pdf 2.5 MB" })).toExist()
	s.expect(Locator.text("Quarterly report.pdf")).toExist()
})
describe("native catalog actions", () => {
	it.each([
		["button", "Retry", "retry"], ["button", "Dismiss", "hide"], ["button", "Create", "create"], ["button", "Feedback, 2", "expand"],
		["button", "Add item", "add"], ["link", /Ada.*online.*Editor/u, "person"], ["radio", "2 of 5 stars, Fair", "score:null"],
		["radio", "5 of 5 stars", "score:5"], ["radio", "No color", "ink:null"], ["radio", "Snow", "ink:#fff"],
		["button", "Review my changes", "Review my changes"], ["button", "Show 4 more", "more"], ["button", "Move person 1 down", "a->1"], ["button", "Remove person 2", "remove:b"],
	] as const)("%s %s dispatches the right message", (kind, name, result) => {
		const s = start()
		s.fire(role(kind, { name }), "press", { x: 0, y: 0 })
		expect(Locator.textOf(s.get(Locator.testId("result")))).toBe(result)
	})
	it("reports loading, count, radio and reorder boundaries without live actions", () => {
		const s = start()
		s.expect(role("alert", { name: /Connection lost/u })).toExist().expect(role("separator", { name: "Yesterday" })).toExist()
		s.expect(role("radio", { name: "Ink", checked: true })).toExist()
		for (const name of ["Add person", "Move person 1 up", "Move person 2 down"]) expect(s.get(role("button", { name })).props?.accessibilityState).toMatchObject({ disabled: true })
		s.props({ shown: 10, loading: true })
		expect(s.get(role("button", { name: "Loading…" })).props?.accessibilityState).toMatchObject({ disabled: true, busy: true })
		s.props({ shown: 14, loading: false }).expect(Locator.text("All 14 rows shown")).toExist().expect(role("button", { name: /Show .* more/u })).toBeAbsent()
	})
	it("keeps fractional and missing values in the accessible summaries", () => {
		const s = start()
		s.expect(role("img", { name: "4.5 out of 5 stars (1,284)" })).toExist().expect(role("img", { name: "Missing photo" })).toExist()
		s.expect(role("img", { name: "Sales: 2 in all, most 3, latest -2." })).toExist()
		expect(barHeights([0, null, NaN, -4, 2])).toEqual([0, null, null, 1, 0.5])
		expect(aspectValue("16 / 9")).toBeCloseTo(16 / 9)
		for (const bad of ["", "xyz", "-3", "4/0", "3/4/5"]) expect(aspectValue(bad)).toBe(1)
	})
	it("uses local calendar days over the DST boundary and preserves first appearance", () => {
		const options = { now: "2026-03-09T04:30:00Z", timeZone: "America/New_York" }
		const before = "2026-03-09T03:59:00Z"
		expect(dayLabel(before, options)).toBe("Yesterday")
		expect(groupByDay([before, options.now, before], (v) => v, options).map((g) => [g.key, g.items.length])).toEqual([["2026-03-08", 2], ["2026-03-09", 1]])
	})
})
