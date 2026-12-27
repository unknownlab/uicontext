import { Schema } from "effect"
import { FormField, make } from "../../../src/native/Form.ts"
import { padded } from "../demo.ts"

const profile = make(Schema.Struct({ name: Schema.String.check(Schema.isMinLength(2)) }), { mode: "onChange" })
export default padded((h, s) => {
	const state = profile.change(profile.init({ name: "" }), "name", s.get("name", "Ada"))
	return FormField(h, { form: "profile", label: "Name", field: profile.validate(state).field("name"), onChange: s.set("name") })
})
