import { CsvImport } from "../../../src/native/CsvImport.ts"
import { importStep, type ImportAction, type ImportState } from "../../../src/CsvImport.core.ts"
import { screen } from "../demo.ts"

const props = { noun: "contact", fields: [{ key: "name", label: "Name", required: true }], sample: { name: "Contacts.csv", text: "Name\nAda\nGrace" } }
export default screen((h, s) => {
	const state = s.get<ImportState>("import", importStep(props, { stage: "pick" }, { type: "sample" }).state)
	const send = (action: ImportAction) => s.to("import", importStep(props, state, action).state)
	return CsvImport(h, { ...props, state, choose: send({ type: "sample" }), send })
})
