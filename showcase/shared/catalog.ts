import { demos } from "./index.ts"
export { demos }
export type Demo = typeof demos[number]
export type Host = "native" | "desktop" | "tui"
export const platforms = { native: "Android", desktop: "GPUI", tui: "OpenTUI" }
export const available = (demo: Demo, host: Host) => demo.hosts.some((key) => key === host)
export const packages = (demo: Demo, host: Host) => {
	const index = demo.hosts.findIndex((key) => key === host)
	return index < 0 ? [] : [demo.id, ...demo.uses, ...demo.extra[index] ?? []].map((id) => `${id}-${host}`)
}
export const install = (demo: Demo, host: Host) => `npx shadcn@latest add ${packages(demo, host).map((name) => `https://uicontext.unknownlab.io/r/${name}.json`).join(" ")}`
export const support = (demo: Demo) => Object.entries(platforms).filter(([id]) => demo.hosts.some((host) => host === id)).map(([, name]) => name).join(" · ")
export function catalog(host: Host, entries?: readonly string[]): Demo[] {
	const items = demos.filter((demo) => available(demo, host))
	if (!entries) return items
	const selected = items.filter(({ id }) => entries.includes(`${id}-${host}`))
	if (selected.length !== entries.length) throw Error(`Invalid ${host} fixtures`)
	return selected
}
export const categories = (items: readonly Demo[]) => ["All", ...new Set(items.map((item) => item.category))]
export const filter = (items: readonly Demo[], query: string, category = "All", host?: Host) => items.filter((demo) => {
	const { id, title, category: group, label, description, uses } = demo
	const terms = [id, title, group, label, description, ...uses, ...(host ? packages(demo, host) : []), host === "desktop" && id === "tables" ? "Split View" : ""]
	return (category === "All" || group === category) && terms.join(" ").toLowerCase().replaceAll("-", " ").includes(query.trim().toLowerCase().replaceAll("-", " "))
})
export const choices = {
	"radio-group": ["Standard", "Express", "Pickup"],
	"segmented-control": ["Day", "Week", "Month"],
} as const
export type ChoiceId = keyof typeof choices
export const options = (id: ChoiceId) => choices[id].map((value) => ({ value, label: value }))
export const activate = (demo: Demo, value: number) => demo.id === "button" ? value + 1 : Number(!value)
export const status = (demo: Demo, value: number) => demo.id === "button" ? `Count: ${value}` : value ? "Enabled" : "Disabled"
