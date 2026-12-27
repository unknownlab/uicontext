import { Component } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../Button.ts"
import { formatCount } from "../../domain/Format.ts"
import { FormField, Input, Select } from "../../FormControls.ts"
import { RadioGroup } from "../../RadioGroup.ts"
import { sx, visuallyHidden } from "../../Sx.ts"
import { color, corner, density, font, motion, space, stroke } from "../../tokens.stylex.ts"
import { AuthFrame, AuthHeader, authStyles, FormAlert } from "./AuthFrame.ts"
import { errorOf, FocusById, isEmail, isPending, refusal, requiredProblem } from "./form.ts"
import { PathIcon, arrowLeftIcon, arrowRightIcon, plusIcon, xIcon } from "./Icons.ts"
import { WorkspaceSetupLogic, WorkspaceSetupMessage, addEntries, invitesProblem, slugProblem, steps, stepWords } from "./WorkspaceSetup.core.ts"

export { UseCase, WorkspaceSetupProps, WorkspaceSetupModel, WorkspaceSetupMessage, WorkspaceSetupEvents, slugify, slugProblem, splitEmails, invitesProblem } from "./WorkspaceSetup.core.ts"

// A new workspace in three short steps: its name and address, what it's for, and who else should
// be in it. The address follows the name until someone edits it. Inviting is optional: Skip moves
// on. Nothing is made until the last step, which sends one request with everything
// (`RequestedCreate`); a refusal ("That address is taken") offers to go back to the step to fix.

const NameInput = /* @__PURE__ */ Html.ref("WorkspaceSetup.name", "input")
const SlugInput = /* @__PURE__ */ Html.ref("WorkspaceSetup.slug", "input")
const DraftInput = /* @__PURE__ */ Html.ref("WorkspaceSetup.draft", "input")
const silent = () => Component.noop

const styles = stylex.create({
	progress: { display: "grid", gap: space.sm },
	progressText: { display: "flex", justifyContent: "space-between", fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
	bars: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: space.xs },
	bar: { height: 4, borderRadius: corner.pill, backgroundColor: color.line, transitionProperty: "background-color", transitionDuration: motion.base },
	barOn: { backgroundColor: color.fg },
	address: {
		display: "flex",
		alignItems: "stretch",
		borderRadius: corner.control,
		minWidth: 0,
	},
	host: {
		display: "flex",
		alignItems: "center",
		paddingInline: space.lg,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.controlLine,
		borderInlineEndWidth: 0,
		borderStartStartRadius: corner.control,
		borderEndStartRadius: corner.control,
		backgroundColor: color.raised,
		color: color.muted,
		fontSize: font.base,
		whiteSpace: "nowrap",
		flexShrink: 0,
	},
	slug: { borderStartStartRadius: 0, borderEndStartRadius: 0, minWidth: 0 },
	inviteRow: { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: space.sm },
	chips: { display: "flex", flexWrap: "wrap", gap: space.sm, margin: 0, padding: 0, listStyle: "none" },
	chip: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xs,
		maxWidth: "100%",
		minWidth: 0,
		paddingInlineStart: space.md,
		paddingInlineEnd: space.xxs,
		height: `calc(${density.control} - 4px)`,
		borderRadius: corner.pill,
		backgroundColor: color.raised,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		fontSize: font.sm,
	},
	chipBad: { borderColor: color.danger, color: color.danger, backgroundColor: `color-mix(in srgb, ${color.danger} 8%, ${color.panel})` },
	chipText: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 },
	chipRemove: {
		display: "grid",
		placeItems: "center",
		flexShrink: 0,
		width: { default: 22, "@media (pointer: coarse)": 32 },
		height: { default: 22, "@media (pointer: coarse)": 32 },
		padding: 0,
		borderWidth: 0,
		borderRadius: corner.pill,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
	},
	footer: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap-reverse" },
	footEnd: { display: "flex", gap: space.sm, marginInlineStart: "auto" },
})

export const WorkspaceSetup = /* @__PURE__ */ Html.component(WorkspaceSetupLogic).make({
	update: {
		ClickedAddInvite: ($) => $.run(HtmlCommand.focus(DraftInput, silent)),
		ClickedRemoveInvite: ($) => $.run(HtmlCommand.focus(DraftInput, silent)),
		ClickedClear: ($) => $.run(HtmlCommand.focus(DraftInput, silent)),
		ClickedEditAddress: ($) => $.run(HtmlCommand.focus(SlugInput, silent)),
		SubmittedStep: ($) => {
			const model = $.model
			if (!model.tried || isPending($.props.outcome)) return model
			if (model.step === "name") return $.run(HtmlCommand.focus(model.name.trim() ? SlugInput : NameInput, silent))
			if (model.step === "use") return $.run(FocusById.make({ id: "workspace-use" }))
			return invitesProblem(model.invites) !== null ? $.run(HtmlCommand.focus(DraftInput, silent)) : model
		},
	},
	view: (h, model) => {
		const props = h.props
		const index = steps.indexOf(model.step)
		const words = stepWords[model.step]
		const busy = isPending(props.outcome, "create")
		const refused = model.step === "invite" ? refusal(props.outcome, "create") : null
		const nameProblem = model.tried ? requiredProblem(model.name, "Enter a name for the workspace.") : undefined
		const addressProblem = model.tried && nameProblem === undefined ? slugProblem(model.slug) : undefined
		const role = model.role ?? props.roles[0]?.value ?? ""
		const body = (() => {
			switch (model.step) {
				case "name":
					return [
						FormField(h, { id: "workspace-name", label: "Workspace name", ...errorOf(nameProblem) }, (attrs) =>
							Input(h, { invalid: nameProblem !== undefined })
								.ref(NameInput)
								.attrs({ ...attrs, name: "organization", autocomplete: "organization", placeholder: "Larkspur Studio", maxlength: "64" })
								.value(model.name)
								.on("input", ({ value }) => WorkspaceSetupMessage.UpdatedName({ name: value })),
						),
						FormField(h, { id: "workspace-slug", label: "Address", description: "Where your team finds the workspace.", ...errorOf(addressProblem) }, (attrs) =>
							h.div.attrs(sx(styles.address)).children(
								h.span.attrs({ "aria-hidden": "true", ...sx(styles.host) }).children(props.host),
								Input(h, { invalid: addressProblem !== undefined, style: styles.slug })
									.ref(SlugInput)
									.attrs({ ...attrs, name: "slug", autocomplete: "off", spellcheck: "false", autocapitalize: "off", placeholder: "larkspur-studio", maxlength: "48", "aria-label": `Address, after ${props.host}` })
									.value(model.slug)
									.on("input", ({ value }) => WorkspaceSetupMessage.UpdatedSlug({ slug: value })),
							),
						),
					]
				case "use":
					return [
						FormField(h, { id: "workspace-use", label: "Use", group: true, ...errorOf(model.tried && model.useCase === null ? "Pick one to continue." : undefined) }, (field) =>
							RadioGroup(h, {
								id: "workspace-use-option",
								value: model.useCase,
								options: props.useCases,
								onChange: (value) => WorkspaceSetupMessage.PickedUseCase({ value }),
								field,
							}),
						),
					]
				case "invite":
					return [
						FormField(h, { id: "workspace-invite", label: "Emails", description: "Separate several with commas, or paste a list.", ...errorOf(invitesProblem(model.invites) ?? undefined) }, (attrs) =>
							h.div.attrs(sx(styles.inviteRow)).children(
								Input(h, { invalid: invitesProblem(model.invites) !== null })
									.ref(DraftInput)
									.attrs({ ...attrs, type: "text", inputmode: "email", name: "invite", autocomplete: "off", spellcheck: "false", autocapitalize: "off", placeholder: "name@company.com" })
									.value(model.draft)
									.on("input", ({ value }) => WorkspaceSetupMessage.UpdatedDraft({ draft: value }))
									.on("keydown", ({ key }) => WorkspaceSetupMessage.PressedDraftKey({ key })),
								Button(h, { emphasis: "outline" })
									.on("click", WorkspaceSetupMessage.ClickedAddInvite())
									.children(PathIcon(h, plusIcon, 14), "Add"),
							),
						),
						model.invites.length > 0 && h.ul.attrs({ "aria-label": `${formatCount(model.invites.length, "person", "people")} to invite`, ...sx(styles.chips) }).children(
							model.invites.map((email) =>
								h.li.key(email).attrs(sx(styles.chip, !isEmail(email) && styles.chipBad)).children(
									h.span.attrs({ title: isEmail(email) ? email : `${email}: not an email`, ...sx(styles.chipText) }).children(email, !isEmail(email) && h.span.attrs(sx(visuallyHidden)).children(", not an email")),
									h.button
										.attrs({ type: "button", "aria-label": `Remove ${email}`, ...sx(styles.chipRemove) })
										.on("click", WorkspaceSetupMessage.ClickedRemoveInvite({ email }))
										.children(PathIcon(h, xIcon, 12)),
								),
							),
						),
						props.roles.length > 1 && FormField(h, { id: "workspace-role", label: "They join as" }, (attrs) =>
							Select(h)
								.attrs({ ...attrs, name: "role" })
								.on("change", ({ value }) => WorkspaceSetupMessage.PickedRole({ role: value }))
								.children(props.roles.map((r) => h.option.key(r.value).attrs({ value: r.value, selected: r.value === role ? "" : undefined }).children(r.label))),
						),
						refused !== null && h.div.children(
							FormAlert(h, { tone: "danger", text: refused }),
							/address|url|taken/iu.test(refused) && Button(h, { emphasis: "ghost", size: "sm" }).on("click", WorkspaceSetupMessage.ClickedEditAddress()).children("Edit the address"),
						),
					]
			}
		})()
		const last = model.step === "invite"
		const count = addEntries(model.invites, model.draft).filter(isEmail).length
		return AuthFrame(h, {
			brand: props.brand,
			wide: true,
			children: [
				h.div.attrs(sx(styles.progress)).children(
					h.div.attrs(sx(styles.progressText)).children(h.span.children(`Step ${index + 1} of ${steps.length}`)),
					h.div.attrs({ role: "progressbar", "aria-label": "Setup progress", "aria-valuemin": "1", "aria-valuemax": String(steps.length), "aria-valuenow": String(index + 1), ...sx(styles.bars) }).children(
						steps.map((s, i) => h.span.key(s).attrs(sx(styles.bar, i <= index && styles.barOn))),
					),
				),
				AuthHeader(h, { align: "start", title: words.title, lede: words.lede, id: "workspace-step-title" }),
				h.form
					.key(model.step)
					.attrs({ novalidate: "", "aria-labelledby": "workspace-step-title", ...sx(authStyles.form) })
					.on("submit", WorkspaceSetupMessage.SubmittedStep())
					.children(
						body,
						h.div.attrs(sx(styles.footer)).children(
							index > 0 && Button(h, { emphasis: "ghost" }).on("click", WorkspaceSetupMessage.ClickedBack()).children(PathIcon(h, arrowLeftIcon, 14), "Back"),
							h.div.attrs(sx(styles.footEnd)).children(
								last && count > 0 && Button(h, { emphasis: "ghost" }).on("click", WorkspaceSetupMessage.ClickedClear()).children("Clear"),
								Button(h, { tone: "primary", type: "submit" })
									.attr("aria-disabled", busy ? "true" : undefined)
									.children(
										!last ? ["Continue", PathIcon(h, arrowRightIcon, 14)]
											: busy ? "Creating workspace…"
												: count === 0 ? "Skip and create workspace"
													: `Create and invite ${formatCount(count, "person", "people")}`,
									),
							),
						),
					),
			],
		})
	},
})
