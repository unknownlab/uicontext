import { Breadcrumbs } from "../../../src/native/Breadcrumbs.ts"
import { screen } from "../demo.ts"

const trail = ["Home", "Team", "Projects", "Library", "Drafts"].map((label) => ({ id: label, label }))
export default screen((h, s) => Breadcrumbs(h, {
	props: { trail: trail.slice(0, s.get("length", trail.length)) },
	onEmit: { RequestedOpen: ({ id }) => s.to("length", trail.findIndex((step) => step.id === id) + 1) },
}))
