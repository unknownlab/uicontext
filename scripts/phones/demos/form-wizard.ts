import { FormWizard, goToStep, nextStep, previousStep, startWizard } from "../../../src/native/Wizard.ts"
import { TextField } from "../../../src/native/TextField.ts"
import { padded } from "../demo.ts"

const steps = [{ id: "profile", title: "Profile" }, { id: "team", title: "Team" }]
export default padded((h, s) => {
	const at = s.get("at", startWizard(steps))
	const team = at.step === "team"
	return FormWizard(h, { id: "setup", steps, at, onBack: s.set("at")(previousStep(steps, at)), onStep: (id) => s.set("at")(goToStep(steps, at, id)),
		onSubmit: s.set("at")(team ? startWizard(steps) : nextStep(steps, at)), nextLabel: team ? "Start over" : undefined,
		children: TextField(h, { label: team ? "Team name" : "Your name", value: s.get(at.step, team ? "Engineering" : "Ada"), onChange: s.set(at.step) }) })
})
