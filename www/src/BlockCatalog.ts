import { UiSchema, type View } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { blockCategories, blocks } from "../../scripts/blocks.ts"
import { renamed } from "../../scripts/catalog.ts"
import { starters } from "../../scripts/starters.ts"
import { blockKeyboard, blockNative } from "../../scripts/hosts.ts"
import { NativeMark } from "./Phone.ts"
import { Icon } from "./icons.ts"
import { PageActions } from "./PageActions.ts"
import { whenAppearance } from "./appearance.ts"
import { sx } from "../../src/Sx.ts"
import { pill } from "./controls.ts"
import { catalog, heading } from "./blockStyles.ts"
import { catalogCard } from "./site.stylex.ts"
import { hostLabels } from "./components.ts"
import { screenshotHref, sourceHosts } from "./sourceExamples.ts"
import { SourceLink } from "./SourceLinks.ts"

export const BlockSlug = Schema.Literals(Object.keys(blocks) as Array<keyof typeof blocks>)
export type BlockSlug = typeof BlockSlug.Type
export const blocksHref = "/blocks"
export const blockHref = (slug: string) => `${blocksHref}/${slug}`
/** A block by its slug, or by a slug it had before a merge: `/blocks/nav-bar` shows the header. */
export const blockOf = (slug: string) => {
	const current = Object.hasOwn(renamed, slug) ? renamed[slug]! : slug
	return Schema.is(BlockSlug)(current) ? { slug: current, ...blocks[current] } : undefined
}

export const StarterSlug = Schema.Literals(Object.keys(starters))
export type StarterSlug = typeof StarterSlug.Type
export const starterOf = (slug: string) => Schema.is(StarterSlug)(slug) ? { slug, ...starters[slug] } : undefined

/** A sample a template's preview can start from instead of its usual one. */
export const Fixture = Schema.Literals(["worst", "empty", "no-repos"])
export type Fixture = typeof Fixture.Type

/** The data a preview shows: the usual sample, or one of the template's other fixtures. */
export const PreviewData = Schema.Literals(["sample", "worst", "empty", "no-repos"])
export type PreviewData = typeof PreviewData.Type

const nativeEntries = new Set(Object.keys(import.meta.glob("../../src/templates/*/native/main.ts", { query: "?raw" })))
export const hasNativeBlock = (slug: string) => Object.hasOwn(blockNative, slug) || nativeEntries.has(`../../src/templates/${starterOf(slug)?.dir}/native/main.ts`)
export const keyboardBlock = (slug: string) => blockKeyboard[slug] ?? starterOf(slug)?.keyboard

export type BlockEntry = { readonly title: string; readonly description: string; readonly screens?: ReadonlyArray<{ readonly path: string }> }

const Host = Schema.Literals(["all", "native", ...sourceHosts])
const Message = UiSchema.TaggedEnum({ Searched: { query: Schema.String }, Filtered: { host: Host }, Selected: { section: Schema.String }, Reset: {} })
const group = (id: string, title: string, intro: string, entries: Record<string, BlockEntry>) => ({
	id, title, intro,
	items: Object.entries(entries).map(([slug, entry]) => {
		const keyboard = keyboardBlock(slug)
		const hosts = { native: hasNativeBlock(slug), desktop: !!keyboard?.desktop, tui: !!keyboard?.tui }
		const text = [slug, entry.title, entry.description, title, hosts.native && "android native", hosts.desktop && "desktop gpui", hosts.tui && "opentui terminal", ...Object.values(starters[slug]?.keyboard ?? {})].filter(Boolean).join(" ").toLowerCase()
		return { slug, ...entry, hosts, text }
	}),
})
const groups = [
	group("starters", "App templates", "Whole apps with routes, sample data and agent tools.", starters),
	...Object.entries(blockCategories).map(([category, { title, intro }]) => group(`screens-${category}`, title, intro,
		Object.fromEntries(Object.entries(blocks).filter(([, entry]) => entry.category === category)))),
]
const initial = { query: "", host: "all", section: "all" } as const

export const BlocksCatalog = Html.component({
	name: "BlocksCatalog",
	model: Schema.Struct({ query: Schema.String, host: Host, section: Schema.String }), message: Message,
}).make({
	init: () => initial,
	update: {
		Searched: ($, { query }) => $.evolve({ query }),
		Filtered: ($, { host }) => $.evolve({ host }),
		Selected: ($, { section }) => $.evolve({ section }),
		Reset: () => initial,
	},
	view: (h, { query, host, section }): View.Content<typeof Message.Type> => {
		const terms = query.toLowerCase().trim().split(/\s+/u)
		const visible = groups.filter(({ id }) => section === "all" || section === id || (section === "screens" && id !== "starters"))
			.map((group) => ({ ...group, items: group.items.filter(({ hosts, text }) => (host === "all" || hosts[host]) && terms.every((term) => text.includes(term))) }))
			.filter(({ items }) => items.length)
		const count = visible.reduce((n, group) => n + group.items.length, 0)
		return h.div.attrs(sx(catalog.shell, catalog.root)).children(
			h.header.attrs(sx(heading.intro)).children(
				h.div.attrs(sx(heading.text)).children(
					h.div.attrs(sx(heading.titleRow)).children(h.h1.attrs(sx(heading.title)).children("Blocks"), PageActions(h, blocksHref)),
					h.p.attrs(sx(heading.lede)).children("Open a live web preview, or choose Docs & code for source and install commands."),
				),
				h.a.attrs({ href: "/docs/installation", ...sx(pill.root) }).children("Setup guide", Icon(h, "arrow", 15)),
			),
			h.div.attrs({ "data-copy-skip": "", ...sx(catalog.tools) }).children(
				h.input.attrs({ type: "search", "aria-label": "Search blocks", placeholder: "Search blocks…", autocomplete: "off", ...sx(catalog.field, catalog.search) })
					.value(query).on("input", ({ value }) => Message.Searched({ query: value })),
				h.select.attrs({ "aria-label": "Section", ...sx(catalog.field) }).value(section).on("change", ({ value }) => Message.Selected({ section: value })).children(
					h.option.attrs({ value: "all" }).children("All sections"), h.option.attrs({ value: "screens" }).children("Individual screens"),
					groups.map(({ id, title }) => h.option.key(id).attrs({ value: id }).children(title)),
				),
				h.div.attrs({ role: "group", "aria-label": "Filter by host", ...sx(catalog.row) }).children(Host.literals.map((value) =>
					h.button.key(value).attrs({ type: "button", "aria-pressed": `${value === host}`, ...sx(pill.root, catalog.small, value === host && pill.primary) })
						.on("click", Message.Filtered({ host: value })).children(value === "all" ? "All hosts" : hostLabels[value]))),
				h.span.attrs({ role: "status", ...sx(catalog.text) }).children(`${count} ${count === 1 ? "result" : "results"}`),
				(query || host !== "all" || section !== "all") && h.button.attrs({ type: "button", ...sx(pill.root, catalog.small) }).on("click", Message.Reset()).children("Reset"),
			),
			!count && h.p.attrs(sx(catalog.groupIntro)).children("No blocks match. Try a different section or reset the filters."),
			visible.map(({ id, title, intro, items }) => {
				const apps = id === "starters"
				return h.section.key(id).attrs({ id: id === "screens-apps" ? "individual-screens" : undefined, "aria-labelledby": id, ...sx(catalog.group) }).children(
					h.div.attrs(sx(catalog.groupHeading)).children(h.h2.attrs({ id, ...sx(catalog.groupTitle) }).children(title), h.p.attrs(sx(catalog.groupIntro)).children(intro)),
					h.ul.attrs(sx(catalog.grid, apps && catalog.templates)).children(items.map(({ slug, title, description, screens, hosts }, index) => {
						const shot = apps && (host === "desktop" || host === "tui") ? host : undefined
						const preview = `${blockHref(slug)}/preview`
						return h.li.key(slug).attrs(sx(catalog.card, catalogCard)).children(
							h.a.attrs({
								href: shot ? screenshotHref(slug, shot) : preview, target: "_blank", rel: "noopener",
								"aria-label": shot ? `Enlarge ${title} ${hostLabels[shot]} screenshot` : `Preview ${title} on the web`,
								...sx(catalog.image),
							}).children(
								shot ? h.img.attrs({ src: screenshotHref(slug, shot), alt: "", loading: "lazy", ...sx(catalog.picture, catalog.shot) }) :
									(["light", "dark"] as const).map((appearance) => h.img.key(appearance).attrs({
										...sx(catalog.picture, whenAppearance[appearance]), src: `/previews/${slug}-${appearance}.webp`,
										alt: "", width: "864", height: "486", decoding: "async", loading: apps && index === 0 ? "eager" : "lazy",
									})),
							),
							h.div.attrs(sx(catalog.body)).children(
								h.h3.attrs(sx(catalog.title, apps && catalog.titleLarge)).children(h.a.attrs({ href: blockHref(slug) }).children(title)),
								Icon(h, "arrow", 16, catalog.arrow),
								h.p.attrs(sx(catalog.text)).children(shot ? starters[slug]?.keyboard?.[shot] : description),
								h.p.attrs(sx(catalog.text, catalog.meta, catalog.row)).children(
									shot ? `${hostLabels[shot]} screenshot` : screens && `${screens.length} ${screens.length === 1 ? "screen" : "screens"}`,
									!shot && hosts.native && NativeMark(h),
									!shot && sourceHosts.map((id) => hosts[id] && h.span.key(id).children(hostLabels[id])),
								),
								h.div.attrs(sx(catalog.text, catalog.row, catalog.meta)).children(
									h.a.attrs({ href: preview, target: "_blank", rel: "noopener", "aria-label": `Web preview of ${title}`, ...sx(pill.root, catalog.small) }).children("Web preview", Icon(h, "diagonal", 13)),
									h.a.attrs({ href: blockHref(slug), "aria-label": `Docs & code for ${title}`, ...sx(pill.root, catalog.small) }).children("Docs & code"),
									apps && sourceHosts.map((id) => hosts[id] && (!shot || shot === id) && SourceLink(h, slug, title, id, true)),
								),
							),
						)
					})),
				)
			}),
		)
	},
})
