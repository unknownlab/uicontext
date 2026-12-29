import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Scene } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopActionToolbar } from "../../src/native/desktop/ActionToolbar.ts"
import { DesktopBanner } from "../../src/native/desktop/Banner.ts"
import { DesktopFavoriteButton } from "../../src/native/desktop/FavoriteButton.ts"
import { DesktopThumbs } from "../../src/native/desktop/Thumbs.ts"
import { DesktopButtonGroup } from "../../src/native/desktop/ButtonGroup.ts"
import { DesktopCheckbox } from "../../src/native/desktop/Checkbox.ts"
import { DesktopCheckboxGroup } from "../../src/native/desktop/CheckboxGroup.ts"
import { DesktopRadioGroup } from "../../src/native/desktop/RadioGroup.ts"
import { DesktopRating } from "../../src/native/desktop/Rating.ts"
import { DesktopSegmentedControl } from "../../src/native/desktop/SegmentedControl.ts"
import { DesktopSwatchPicker } from "../../src/native/desktop/SwatchPicker.ts"
import { DesktopSwitch } from "../../src/native/desktop/Switch.ts"
import { DesktopTabs } from "../../src/native/desktop/Tabs.ts"
import { DesktopToggle } from "../../src/native/desktop/Toggle.ts"
import { DesktopToggleGroup } from "../../src/native/desktop/ToggleGroup.ts"
import { desktop } from "../../src/native/tokens.ts"
import { role } from "./native.ts"

const press = { x: 0, y: 0 }
const button = (name: string) => role("button", { name })
const radio = (name: string) => role("radio", { name })
const check = (name: string) => role("checkbox", { name })
const Msg = UiSchema.TaggedEnum({ Pick: { value: Schema.String }, Hover: { hovered: Schema.NullOr(Schema.String) } })
const pick = (value: string) => Msg.Pick({ value })
const Controls = Native.component({
	name: "PointerControls", props: Schema.Struct({ disabled: Schema.Boolean }), message: Msg,
	model: Schema.Struct({ value: Schema.String, hovered: Schema.NullOr(Schema.String) }),
}).make({
	init: () => ({ value: "", hovered: null }),
	update: { Pick: ($, { value }) => $.evolve({ value }), Hover: ($, { hovered }) => $.evolve({ hovered }) },
	view: (h, model) => {
		const { disabled } = h.props
		const hover = { hovered: model.hovered, onHover: (hovered: string | null) => Msg.Hover({ hovered }) }
		const selected = model.value === "on"
		const toggle = (on: boolean) => pick(on ? "on" : "off")
		return h.view.children(
			DesktopFavoriteButton(h, { on: selected, onPress: toggle(!selected), disabled }),
			DesktopThumbs(h, { rating: model.value === "up" || model.value === "down" ? model.value : null,
				onRate: (rating) => pick(rating ?? "clear"), disabled, ...hover }),
			DesktopBanner(h, { title: "Save failed", tone: "danger", action: { label: "Retry", onPress: pick("retry") }, onDismiss: pick("dismiss") }),
			DesktopSwitch(h, { label: "Sound", checked: selected, onToggle: toggle, disabled }),
			DesktopCheckbox(h, { label: "Updates", checked: selected, indeterminate: model.value === "", disabled, onToggle: toggle, ...hover }),
			DesktopCheckboxGroup(h, { legend: "Alerts", options: [{ label: "Push", value: "push" }, { label: "Email", value: "email" }],
				value: ["email"], max: 1, onChange: (value) => pick(value.join(",")), ...hover }),
			DesktopRadioGroup(h, { label: "Color", value: model.value, options: [{ label: "Light", value: "light" }, { label: "Dark", value: "dark" }],
				onChange: pick, disabled, ...hover }),
			DesktopSegmentedControl(h, { label: "Scale", value: model.value, options: [{ label: "Days", value: "days" }, { label: "Months", value: "months" }],
				onChange: pick, disabled, ...hover }),
			DesktopToggle(h, { label: "Bold", pressed: selected, onPress: toggle(!selected), disabled }),
			DesktopToggleGroup(h, { label: "Marks", value: ["b"], multiple: true, items: [{ label: "Italic", value: "i", shortcut: "mod+i" }],
				onChange: (values) => pick(values.join(",")), disabled, ...hover }),
			DesktopButtonGroup(h, { label: "Zoom", buttons: [{ label: "Fit", onPress: pick("fit") }, { label: "Reset", onPress: pick("reset"), disabled }] }),
			DesktopActionToolbar(h, { label: "File", items: [{ value: "save", label: "Save", shortcut: "mod+s" }], onPress: pick, disabled }),
			DesktopRating(h, { label: "Review", value: 1, max: 2, words: ["Poor", "Good"], onChange: (n) => pick(String(n)), ...hover }),
			DesktopSwatchPicker(h, { label: "Fill", swatches: [{ value: "#114488", name: "Ocean" }], value: null, onChange: (value) => pick(value ?? "none"), ...hover }),
			DesktopTabs(h, { label: "Tabs", value: model.value === "history" ? "history" : "latest", onChange: pick,
				items: [{ value: "latest", label: "Recent", keepMounted: true }, { value: "history", label: "Archive" }], panel: (id) => h.text.children(`View ${id}`), ...hover }),
			h.text.prop("testID", "chosen").children(model.value),
		)
	},
})

it("exposes disabled and capped choices without turning them into focus stops", () => {
	const s = Scene.start(Controls, { disabled: true })
	for (const item of [role("switch"), check("Updates"), check("Push"), radio("Dark"), radio("Days"), button("Reset"), button("Bold"), button("Italic"), button("Helpful"), button("Not helpful"), button("Add to favorites")]) {
		expect(s.get(item).props).toMatchObject({ focusable: false, cursor: "auto", accessibilityState: { disabled: true } })
	}
	expect(s.get(check("Email")).props).toMatchObject({ focusable: true, minHeight: desktop.control })
})

it("keeps controlled values, shortcuts, mixed states and tab panels on the pointer surface", () => {
	const s = Scene.start(Controls, { disabled: false })
	const value = () => Locator.textOf(s.get(Locator.testId("chosen")))
	expect(s.get(check("Updates")).props?.accessibilityState).toMatchObject({ checked: "mixed" })
	s.fire(check("Updates"), "press", press)
	expect(value()).toBe("on")
	s.fire(role("switch"), "press", press)
	expect(value()).toBe("off")
	s.fire(button("Italic"), "press", press)
	expect(value()).toBe("b,i")
	s.fire(button("Save  mod+s"), "press", press)
	expect(value()).toBe("save")
	s.fire(radio("Months"), "press", press)
	expect(s.get(radio("Months")).props?.accessibilityState).toMatchObject({ checked: true })
	s.fire(button("Archive"), "pointerEnter", {}).expect(Locator.text("View history")).toBeAbsent()
	s.fire(button("Archive"), "press", press).expect(Locator.text("View history")).toExist()
	expect(s.get(role("tabpanel", { name: "Recent" })).props?.accessibilityElementsHidden).toBe(true)
})

it("keeps star and rating names in sync and separates banner recovery from dismissal", () => {
	const s = Scene.start(Controls, { disabled: false })
	const value = () => Locator.textOf(s.get(Locator.testId("chosen")))
	s.fire(button("Add to favorites"), "press", press)
	expect(s.get(button("Remove from favorites")).props).toMatchObject({ focusable: true, accessibilityState: { selected: true } })
	s.fire(button("Remove from favorites"), "press", press)
	expect(value()).toBe("off")
	s.fire(button("Helpful"), "pointerEnter", {})
	expect(value()).toBe("off")
	s.fire(button("Helpful"), "press", press)
	expect(value()).toBe("up")
	s.fire(button("Not helpful"), "press", press)
	expect(s.get(button("Not helpful")).props).toMatchObject({ focusable: true, width: desktop.control, accessibilityState: { selected: true } })
	s.fire(button("Not helpful"), "press", press)
	expect(value()).toBe("clear")
	s.expect(role("alert", { name: "Announcement: Save failed" })).toExist()
	for (const name of ["Retry", "Dismiss"]) {
		expect(s.get(button(name)).props).toMatchObject({ focusable: true, cursor: "pointer" })
		s.fire(button(name), "press", press)
		expect(value()).toBe(name.toLowerCase())
	}
})

it("previews scores and colors without committing either value", () => {
	const s = Scene.start(Controls, { disabled: false })
	const star = role("radio", { name: /^2 of 2/u })
	s.fire(star, "pointerEnter", {}).expect(Locator.text("Good")).toExist()
	expect(s.get(star).props?.accessibilityState).toMatchObject({ checked: false })
	s.fire(star, "pointerLeave", {}).expect(Locator.text("Poor")).toExist()
	s.fire(radio("Ocean"), "pointerEnter", {}).expect(Locator.text("Ocean")).toExist()
	s.fire(radio("Ocean"), "press", press)
	expect(Locator.textOf(s.get(Locator.testId("chosen")))).toBe("#114488")
})
