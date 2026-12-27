import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Input } from "./FormControls.ts"
import { sx } from "./Sx.ts"
import { color, corner, density, font, leading, motion, space, stroke } from "./tokens.stylex.ts"
import { labels, localeOf } from "./Locale.ts"
import { phoneInputLabels } from "./locale/en/phoneInput.ts"
import { countryName, flagOf } from "./domain/Region.ts"
import { PhoneInputLogic, PhoneInputMessage, formatPhone, offered, shownOf } from "./PhoneInput.core.ts"

export { flagOf } from "./domain/Region.ts"
export { type PhoneCountry, type ParsedPhone, PhoneInputProps, PhoneInputEvents, PhoneInputLogic, phoneCountries, countryFromDial, nationalDigits, formatPhone, toE164, isValidPhone, parsePhone } from "./PhoneInput.core.ts"

const { t } = labels(phoneInputLabels)

// PhoneInput: a phone number with its country: a flag and calling code to pick from, and the number
// beside it. Type it the way it's written at home ("07700 900123") or with its code ("+44 7700
// 900123"): a code typed or pasted picks the country, a leading 0 is dropped, and on leaving the
// field the number is spaced the way that country writes it. The app gets it as one string the
// world dials, "+447700900123", and whether it has the digits that country's numbers have.
//
//   FormField(h, { id: "phone", label: "Mobile", error }, (field) =>
//     PhoneInput(h, { props: { field, value: model.phone, country: "US" },
//       onEmit: { RequestedChange: ({ value, valid }) => Msg.ChangedPhone({ value, valid }) } }))
//
// The countries are a list most apps need, each with its calling code, how its numbers are spaced
// and how many digits they have; pass `countries` (codes from `phoneCountries`) to offer fewer or
// put some first. Names come from the browser in the reader's language.

const styles = stylex.create({
	root: { display: "flex", minInlineSize: 0, inlineSize: "100%" },
	picker: {
		position: "relative",
		flexShrink: 0,
		display: "flex",
		alignItems: "center",
		gap: space.xs,
		boxSizing: "border-box",
		minBlockSize: density.field,
		paddingInlineStart: space.md,
		paddingInlineEnd: space.sm,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: { default: color.controlLine, ":has(:focus-visible)": color.focusRing },
		borderStartStartRadius: corner.control,
		borderEndStartRadius: corner.control,
		backgroundColor: { default: color.raised, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
		fontVariantNumeric: "tabular-nums",
		zIndex: { default: null, ":focus-within": 1 },
		transitionProperty: "border-color, background-color",
		transitionDuration: motion.fast,
		outline: { default: "none", ":has(:focus-visible)": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: 0,
	},
	pickerInvalid: { borderColor: color.danger },
	pickerDisabled: { cursor: "not-allowed" },
	flag: { fontSize: "1.15em", lineHeight: leading.solid },
	// the native list sits over the flag and code: a tap opens the phone's own picker
	select: {
		position: "absolute",
		// over the border too, so the whole box takes the tap
		insetBlock: `calc(-1 * ${stroke.control})`,
		insetInline: `calc(-1 * ${stroke.control})`,
		opacity: 0,
		cursor: { default: "pointer", ":disabled": "not-allowed" },
		fontSize: "1rem",
		appearance: "none",
	},
	caret: { color: color.muted, flexShrink: 0 },
	input: {
		flexGrow: 1,
		marginInlineStart: -1,
		borderStartStartRadius: 0,
		borderEndStartRadius: 0,
		fontVariantNumeric: "tabular-nums",
		// a number reads left to right in any language
		direction: "ltr",
	},
})

/** A phone number with its country's flag and calling code, handed over as "+447700900123". */
export const PhoneInput = /* @__PURE__ */ Html.component(PhoneInputLogic).make({
	view: (h, model) => {
		const props = h.props
		const list = offered(props)
		const { country, text } = shownOf(props, model)
		const field = props.field
		const invalid = field?.["aria-invalid"] === "true"
		const name = countryName(country.code, localeOf(h, props.locale))
		const example = formatPhone("1234567890123".slice(0, Math.max(...country.lengths)), country)
		return h.div.attrs(sx(styles.root)).children(
			h.div.attrs(sx(styles.picker, invalid && styles.pickerInvalid, props.disabled && styles.pickerDisabled)).children(
				h.span.attrs({ "aria-hidden": "true", ...sx(styles.flag) }).children(flagOf(country.code)),
				h.span.attrs({ "aria-hidden": "true", dir: "ltr" }).children(`+${country.dial}`),
				h.svg.attrs({ viewBox: "0 0 12 12", width: "12", height: "12", fill: "none", "aria-hidden": "true", ...sx(styles.caret) }).children(
					h.path.attrs({ d: "M3 4.5 6 7.5l3-3", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" }),
				),
				h.select
					.attrs({
						"aria-label": t(h, "phoneInput.countryCallingCodeName", { name, dial: country.dial }),
						disabled: props.disabled === true ? "" : undefined,
						...sx(styles.select),
					})
					.value(country.code)
					.on("change", ({ value }) => PhoneInputMessage.PickedCountry({ code: value }))
					.children(list.map((option) => h.option.key(option.code).attrs({ value: option.code }).children(`${flagOf(option.code)} ${countryName(option.code, localeOf(h, props.locale))} +${option.dial}`))),
			),
			Input(h, { invalid, style: styles.input })
				.attrs({
					type: "tel",
					inputmode: "tel",
					autocomplete: "tel-national",
					placeholder: example,
					id: field?.id,
					"aria-describedby": field?.["aria-describedby"],
					"aria-labelledby": field?.["aria-labelledby"],
					"aria-required": field?.["aria-required"],
					"aria-label": field === undefined ? props.label : undefined,
					disabled: props.disabled === true ? "" : undefined,
				})
				.value(text)
				.on("input", ({ value }) => PhoneInputMessage.UpdatedText({ text: value }))
				.on("blur", PhoneInputMessage.LeftField()),
		)
	},
})
