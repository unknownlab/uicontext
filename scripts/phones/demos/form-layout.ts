import { FormSection, SaveBar } from "../../../src/native/FormLayout.ts"
import { TextField } from "../../../src/native/TextField.ts"
import { padded } from "../demo.ts"

export default padded((h, s) => {
	const saved = s.get("saved", "Design")
	const name = s.get("name", "Design team")
	return FormSection(h, { title: "Team", description: "Shown on shared projects.", children: [
		TextField(h, { label: "Name", value: name, onChange: s.set("name") }),
		SaveBar(h, { state: name === saved ? "clean" : "dirty", onDiscard: s.set("name")(saved), onSave: s.set("saved")(name) }),
	] })
})
