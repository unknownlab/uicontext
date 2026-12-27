import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { formatCount } from "../../domain/Format.ts"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { isEmail, isPending, requiredProblem } from "./auth.ts"

export const UseCase = /* @__PURE__ */ Schema.Struct({ value: Schema.String, label: Schema.String, description: Schema.String })
export type UseCase = typeof UseCase.Type

export const WorkspaceSetupProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	/** the address's host, shown before the slug: "tidewater.app/" */
	host: Schema.String,
	useCases: Schema.Array(UseCase),
	/** the roles an invitation may give, first is the default */
	roles: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
	/** the app's answer to request `create` */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type WorkspaceSetupProps = typeof WorkspaceSetupProps.Type

const Step = /* @__PURE__ */ Schema.Literals(["name", "use", "invite"])
type Step = typeof Step.Type
export const steps: ReadonlyArray<Step> = ["name", "use", "invite"]

export const WorkspaceSetupModel = /* @__PURE__ */ Schema.Struct({
	step: Step,
	name: Schema.String,
	slug: Schema.String,
	/** the slug was typed, so it no longer follows the name */
	slugEdited: Schema.Boolean,
	useCase: Schema.NullOr(Schema.String),
	draft: Schema.String,
	invites: Schema.Array(Schema.String),
	role: Schema.NullOr(Schema.String),
	tried: Schema.Boolean,
})
export type WorkspaceSetupModel = typeof WorkspaceSetupModel.Type

export const WorkspaceSetupMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedName: { name: Schema.String },
	UpdatedSlug: { slug: Schema.String },
	PickedUseCase: { value: Schema.String },
	UpdatedDraft: { draft: Schema.String },
	PressedDraftKey: { key: Schema.String },
	ClickedAddInvite: {},
	ClickedRemoveInvite: { email: Schema.String },
	PickedRole: { role: Schema.String },
	SubmittedStep: {},
	ClickedBack: {},
	ClickedClear: {},
	ClickedEditAddress: {},
})

export const WorkspaceSetupEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedCreate: {
		name: Schema.String,
		slug: Schema.String,
		useCase: Schema.String,
		invites: Schema.Array(Schema.String),
		role: Schema.String,
	},
})

/** "Larkspur Studio" → "larkspur-studio": lowercase letters, digits and single dashes. */
export const slugify = (text: string) =>
	text
		.normalize("NFKD")
		.replaceAll(/[̀-ͯ]/gu, "")
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/gu, "-")
		.replaceAll(/^-+|-+$/gu, "")
		.slice(0, 48)

export const slugProblem = (slug: string) =>
	slug === "" ? "Choose an address."
		: slug.length < 3 ? "Use at least 3 characters."
			: /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u.test(slug) ? undefined
				: "Use lowercase letters, numbers and dashes, starting and ending with a letter or number."

/** The emails in what was typed or pasted: split on commas, spaces, semicolons and new lines. */
export const splitEmails = (text: string) => text.split(/[\s,;]+/u).map((e) => e.trim()).filter((e) => e !== "")

/**
 * Adds what's in `text` to the list, each once. An entry that isn't an email joins the list too,
 * marked, so typing on doesn't glue the next address to it; it's removed like any other.
 */
export const addEntries = (invites: ReadonlyArray<string>, text: string) => {
	const found = splitEmails(text).map((e) => (isEmail(e) ? e.toLowerCase() : e))
	return [...invites, ...found.filter((e, i) => !invites.includes(e) && found.indexOf(e) === i)]
}

/** What's wrong with the list, or null: the entries that aren't emails. */
export const invitesProblem = (invites: ReadonlyArray<string>) => {
	const bad = invites.filter((e) => !isEmail(e))
	return bad.length === 0 ? null : bad.length === 1 ? `“${bad[0]}” isn’t an email. Fix it or remove it.` : `${formatCount(bad.length, "entry", "entries")} aren’t emails. Fix or remove them.`
}

export const stepWords: Record<Step, { readonly title: string; readonly lede: string }> = {
	name: { title: "Name your workspace", lede: "Use your company or team name. You can change it later." },
	use: { title: "What will you use it for?", lede: "We’ll set up a starting project to match." },
	invite: { title: "Invite your team", lede: "They’ll get an email with a link to join. You can invite people later too." },
}

const definition = /* @__PURE__ */ Component.define({
	name: "WorkspaceSetup",
	props: WorkspaceSetupProps,
	model: WorkspaceSetupModel,
	message: WorkspaceSetupMessage,
	events: WorkspaceSetupEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const WorkspaceSetupLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ step: "name", name: "", slug: "", slugEdited: false, useCase: null, draft: "", invites: [], role: null, tried: false }),
	update: {
		UpdatedName: ($, { name }) => $.evolve({ name, slug: (slug) => ($.model.slugEdited ? slug : slugify(name)) }),
		UpdatedSlug: ($, { slug }) => $.evolve({ slug: slug.toLowerCase().replaceAll(/\s+/gu, "-"), slugEdited: true }),
		PickedUseCase: ($, { value }) => $.evolve({ useCase: value }),
		UpdatedDraft: ($, { draft }) => {
			// a comma or space finishes the email before it, and a pasted list adds all but the last
			if (!/[\s,;]/u.test(draft)) return $.evolve({ draft })
			const ends = /[\s,;]$/u.test(draft)
			const parts = splitEmails(draft)
			const rest = ends ? "" : (parts.at(-1) ?? "")
			return $.evolve({ invites: (list) => addEntries(list, (ends ? parts : parts.slice(0, -1)).join(",")), draft: rest })
		},
		PressedDraftKey: ($, { key }) =>
			key === "Backspace" && $.model.draft === "" && $.model.invites.length > 0
				? $.evolve({ invites: (list) => list.slice(0, -1) })
				: $.model,
		ClickedAddInvite: ($) => $.evolve({ invites: (list) => addEntries(list, $.model.draft), draft: "" }),
		ClickedRemoveInvite: ($, { email }) => $.evolve({ invites: (list) => list.filter((e) => e !== email) }),
		PickedRole: ($, { role }) => $.evolve({ role }),
		ClickedBack: ($) => $.evolve({ step: steps[Math.max(0, steps.indexOf($.model.step) - 1)]!, tried: false }),
		ClickedClear: ($) => $.evolve({ invites: [], draft: "" }),
		ClickedEditAddress: ($) => $.evolve({ step: "name", tried: false }),
		SubmittedStep: ($) => {
			const model = $.model
			if (isPending($.props.outcome)) return model
			switch (model.step) {
				case "name": {
					if (requiredProblem(model.name, "") !== undefined) return $.evolve({ tried: true })
					if (slugProblem(model.slug) !== undefined) return $.evolve({ tried: true })
					return $.evolve({ step: "use", tried: false })
				}
				case "use":
					return model.useCase === null
						? $.evolve({ tried: true })
						: $.evolve({ step: "invite", tried: false })
				case "invite": {
					// an email still in the field counts, so nobody loses the last one they typed
					const invites = addEntries(model.invites, model.draft)
					if (invitesProblem(invites) !== null) return $.evolve({ invites, draft: "", tried: true })
					return $.evolve({ invites, draft: "", tried: true }).emit(
						WorkspaceSetupEvents.RequestedCreate({
							name: model.name.trim(),
							slug: model.slug,
							useCase: model.useCase ?? "",
							invites,
							role: model.role ?? $.props.roles[0]?.value ?? "member",
						}),
					)
				}
			}
		},
	},
})
