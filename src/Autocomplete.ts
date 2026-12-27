import { AutocompleteLogic, AutocompleteMessage as Message, splitMatch } from "./Autocomplete.core.ts"
import { Html } from "effect/ui/html"
import { Autocomplete as KitAutocomplete } from "effect/ui/kit"
import * as stylex from "@stylexjs/stylex"
export { AutocompleteSuggestion, AutocompleteProps, AutocompleteEvents, splitMatch } from "./Autocomplete.core.ts"
import { motionStyles } from "./Motion.ts"
import { sx, visuallyHidden } from "./Sx.ts"
import { color, corner, density, elevation, font, motion, space, stroke, weight } from "./tokens.stylex.ts"
import { only } from "./Emit.ts"
import { countLabel, labels } from "./Locale.ts"
import { autocompleteLabels } from "./locale/en/autocomplete.ts"

const { t } = labels(autocompleteLabels)

// Autocomplete: a text field that suggests as you type, and keeps whatever you write: a city, a
// job title, an address, a search. Unlike a Combobox, the text is the value; a suggestion only fills
// it in. Suggestions can come from a fixed list the field filters itself, or from the app as the
// text changes (`remote`), such as an address lookup, with a line saying it's looking.
//
//   Autocomplete(h, { key: "city", props: { label: "City", value: model.city, suggestions: cities },
//     onEmit: { RequestedChange: ({ value }) => Msg.ChangedCity({ value }) } })
//
// The kit's Autocomplete: the input is a combobox, Down opens the list and moves through it, Enter
// takes the highlighted suggestion, Escape closes the list and a second Escape clears the text.

const styles = stylex.create({
	field: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { fontSize: font.sm, fontWeight: weight.medium, color: color.fg },
	group: {
		display: "flex",
		alignItems: "center",
		blockSize: density.control,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: { default: color.controlLine, ":has(input:focus-visible)": color.focusRing },
		borderRadius: corner.control,
		backgroundColor: { default: color.panel, ":has(input:disabled)": color.raised },
		transitionProperty: "border-color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.ease,
		outline: { default: "none", ":has(input:focus-visible)": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: 0,
	},
	input: {
		flexGrow: 1,
		minInlineSize: 0,
		// reaches over the group's border, so the field is the whole control height to a finger
		blockSize: `calc(100% + 2 * ${stroke.control})`,
		marginBlock: `calc(-1 * ${stroke.control})`,
		paddingInline: space.md,
		borderWidth: 0,
		backgroundColor: "transparent",
		color: color.fg,
		fontFamily: "inherit",
		fontSize: { default: font.base, "@media (pointer: coarse)": "1rem" },
		outline: "none",
		"::placeholder": { color: color.faint },
	},
	clear: {
		position: "relative",
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		flexShrink: 0,
		inlineSize: `calc(${density.control} - 8px)`,
		blockSize: `calc(${density.control} - 8px)`,
		marginInlineEnd: space.xs,
		padding: 0,
		borderWidth: 0,
		borderRadius: corner.pill,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		cursor: "pointer",
		"::after": { content: "''", position: "absolute", inset: -10 },
	},
	positioner: { margin: 0, padding: 0, borderWidth: 0, backgroundColor: "transparent", outline: "none", zIndex: 30 },
	popup: {
		boxSizing: "border-box",
		inlineSize: "var(--anchor-width)",
		minInlineSize: 200,
		maxBlockSize: "min(320px, var(--available-height))",
		overflowY: "auto",
		overscrollBehavior: "contain",
		padding: space.xs,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.popover,
		backgroundColor: color.overlay,
		color: color.fg,
		boxShadow: elevation.menu,
	},
	item: {
		display: "grid",
		gap: space.xxs,
		alignContent: "center",
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		paddingBlock: space.xs,
		paddingInline: space.md,
		borderRadius: `calc(${corner.control} - 2px)`,
		cursor: "default",
		backgroundColor: { default: "transparent", ":is([data-highlighted])": color.hover },
	},
	itemLabel: { fontSize: font.base, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	match: { fontWeight: weight.semibold },
	itemText: { fontSize: font.sm, color: color.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	note: { paddingBlock: space.sm, paddingInline: space.md, fontSize: font.sm, color: color.muted },
})

export const Autocomplete = /* @__PURE__ */ Html.component(AutocompleteLogic).make({
	view: (h, model) => {
		const props = h.props
		const items = props.suggestions.map((s) => ({ value: s.value, label: s.label }))
		return KitAutocomplete(h, {
			props: {
				open: model.open,
				value: props.value,
				items,
				...(props.remote === true ? { filteredItems: items } : {}),
				autoHighlight: false,
				disabled: props.disabled === true,
				...(props.name === undefined ? {} : { name: props.name }),
				side: "bottom",
				align: "start",
				sideOffset: 4,
			},
			onEmit: only({
				RequestedOpen: () => Message.Opened(),
				RequestedClose: () => Message.Closed(),
				Updated: ({ value }) => Message.Updated({ value }),
			}),
			view: (auto) => {
				const shown = auto.items
				return h.div.attrs(sx(styles.field)).children(
					auto.label(h.div).attrs(sx(props.hideLabel === true ? visuallyHidden : styles.label)).children(props.label),
					auto.inputGroup(h.div).attrs(sx(styles.group)).children(
						auto.input(h.input).attrs({ placeholder: props.placeholder, autocomplete: props.autocomplete ?? "off", spellcheck: "false", ...sx(styles.input) }),
						auto.clear({ element: h.button.attrs({ type: "button", "aria-label": t(h, "autocomplete.clearLabel", { label: props.label.toLowerCase() }), ...sx(styles.clear) }) })?.children(
							h.svg.attrs({ width: "12", height: "12", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true" }).children(
								h.path.attrs({ d: "M3 3l6 6M9 3l-6 6", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round" }),
							),
						),
					),
					auto.positioner(h.div).attrs(sx(styles.positioner)).children(
						auto.popup(h.div).attrs(sx(motionStyles.popup, styles.popup)).children(
							props.loading === true ? h.div.attrs(sx(styles.note)).children(t(h, "autocomplete.looking")) : null,
							auto.empty(h.div).children(props.loading === true ? null : h.div.attrs(sx(styles.note)).children(props.empty ?? t(h, "autocomplete.noSuggestions"))),
							auto.list(h.div).children(
								shown.map(({ value, label }) => {
									const suggestion = props.suggestions.find((s) => s.value === value)
									const [before, match, after] = splitMatch(label, props.value)
									return auto.item({ element: h.div, value }).attrs(sx(styles.item)).children(
										h.span.attrs(sx(styles.itemLabel)).children(before, match === "" ? null : h.span.attrs(sx(styles.match)).children(match), after),
										suggestion?.description === undefined ? null : h.span.attrs(sx(styles.itemText)).children(suggestion.description),
									)
								}),
							),
							auto.status(h.div).attrs(sx(visuallyHidden)).children(
								props.loading === true ? t(h, "autocomplete.lookingForSuggestions") : (shown.length === 0 ? "" : countLabel(h, shown.length, "suggestion")),
							),
						),
					),
				)
			},
		})
	},
})
