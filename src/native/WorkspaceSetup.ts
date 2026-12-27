import * as Native from "@effect/ui-native/Native"
import { WorkspaceSetupLogic, WorkspaceSetupMessage as Msg, invitesProblem, slugProblem, steps, stepWords } from "../blocks/saas/WorkspaceSetup.core.ts"
import { isEmail, isPending, outcomeOf, refusal, requiredProblem } from "../blocks/saas/auth.ts"
import { AuthFrame } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { focusField, fieldRef } from "./Form.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { RadioGroup } from "./RadioGroup.ts"
import { TextField } from "./TextField.ts"
import { FormWizard } from "./Wizard.ts"

export { WorkspaceSetupProps, WorkspaceSetupEvents, WorkspaceSetupMessage, WorkspaceSetupModel } from "../blocks/saas/WorkspaceSetup.core.ts"
const pages = steps.map((id) => ({ id, title: stepWords[id].title }))
const focus = (path: string) => focusField("workspace", path)

export const WorkspaceSetup = Native.component(WorkspaceSetupLogic).make({
	update: {
		ClickedAddInvite: ($) => $.run(focus("draft")), ClickedRemoveInvite: ($) => $.run(focus("draft")),
		ClickedClear: ($) => $.run(focus("draft")), ClickedEditAddress: ($) => $.run(focus("slug")),
		SubmittedStep: ($) => {
			const m = $.model
			if (!m.tried || isPending($.props.outcome)) return m
			if (m.step === "name") return $.run(focus(m.name.trim() ? "slug" : "name"))
			return m.step === "invite" && invitesProblem(m.invites) !== null ? $.run(focus("draft")) : m
		},
	},
	view: (h, m) => {
		const p = h.props
		const busy = isPending(p.outcome)
		const reason = refusal(p.outcome, "create")
		const index = steps.indexOf(m.step)
		const problem = m.tried ? invitesProblem(m.invites) : null
		if (outcomeOf(p.outcome, "create")?._tag === "Accepted") return AuthFrame(h, p.brand, "Workspace created", `${p.host}${m.slug}`)
		const body = m.step === "name" ? [
			TextField(h, { label: "Workspace name", testID: "workspace-name", inputRef: fieldRef("workspace", "name"), value: m.name, disabled: busy,
				error: m.tried ? requiredProblem(m.name, "Enter a name for the workspace.") : undefined, onChange: (name) => Msg.UpdatedName({ name }) }),
			TextField(h, { label: "Address", testID: "workspace-slug", inputRef: fieldRef("workspace", "slug"), description: `${p.host}${m.slug}`,
				autoCorrect: false, autoCapitalize: "none", value: m.slug, disabled: busy, error: m.tried ? slugProblem(m.slug) : undefined,
				onChange: (slug) => Msg.UpdatedSlug({ slug }), onSubmit: Msg.SubmittedStep() }),
		] : m.step === "use" ? [
			RadioGroup(h, { label: "Use case", value: m.useCase, options: p.useCases, disabled: busy, onChange: (value) => Msg.PickedUseCase({ value }) }),
			m.tried && !m.useCase && InlineNotice(h, { tone: "danger", text: "Choose how you’ll use the workspace." }),
		] : [
			TextField(h, { label: "Email addresses", testID: "workspace-draft", inputRef: fieldRef("workspace", "draft"), keyboard: "email-address", autoCorrect: false,
				autoCapitalize: "none", value: m.draft, disabled: busy, error: problem ?? undefined, onChange: (draft) => Msg.UpdatedDraft({ draft }), onSubmit: Msg.ClickedAddInvite() }),
			Button(h, { label: "Add invite", disabled: busy || !m.draft.trim(), onPress: Msg.ClickedAddInvite() }),
			...m.invites.map((email) => Button(h, { label: `${email} ×`, accessibilityLabel: `Remove ${email}`, disabled: busy, tone: isEmail(email) ? "neutral" : "danger",
				onPress: Msg.ClickedRemoveInvite({ email }) }).key(email)),
			m.invites.length > 0 && Button(h, { label: "Clear all", disabled: busy, onPress: Msg.ClickedClear() }),
			RadioGroup(h, { label: "Role", options: p.roles, value: m.role ?? p.roles[0]?.value ?? null, disabled: busy, onChange: (role) => Msg.PickedRole({ role }) }),
			reason !== null && InlineNotice(h, { tone: "danger", text: reason }),
		]
		return AuthFrame(h, p.brand, "Set up your workspace", `${index + 1} / ${pages.length}`,
			FormWizard(h, { id: "workspace", steps: pages, at: { step: m.step, done: steps.slice(0, index), skipped: [] }, busy,
				lead: stepWords[m.step].lede, children: body, onBack: Msg.ClickedBack(), onStep: (id) => id === "name" ? Msg.ClickedEditAddress() : Msg.ClickedBack(),
				onSubmit: Msg.SubmittedStep(), nextLabel: m.step === "invite" ? "Create workspace" : undefined }))
	},
})
