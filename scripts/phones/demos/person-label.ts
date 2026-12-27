import { PersonLabel } from "../../../src/native/PersonLabel.ts"
import { ada, alan, scout, screen } from "../demo.ts"

export default screen(
	(h) => PersonLabel(h, { person: { ...ada, presence: "active" }, meta: "Design" }),
	(h) => PersonLabel(h, { person: alan, meta: "Engineering" }),
	(h) => PersonLabel(h, { person: { ...scout, agent: true }, meta: "Review assistant" }),
)
