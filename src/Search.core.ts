import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { Citation } from "./Conversation.core.ts"
import { Glyph } from "./domain/Glyph.ts"
import { allows, Can } from "./domain/Permission.ts"
import { RunStatus } from "./domain/Run.ts"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"
import { type LabelOwner, labels, countLabel } from "./locale/labels.ts"
import { searchLabels } from "./locale/en/search.ts"
import { runsLabels } from "./locale/en/runs.ts"

// A search's props, results, query, events and rules, with no host. The browser's view is
// Search.ts, the phone's native/Search.ts.

/**
 * A query split into its words and its scope tokens: "launch from:@maya has:file" is
 * `{ text: "launch", scopes: { "from:": ["@maya"], "has:": ["file"] } }`.
 */
export const parseSearchQuery = (query: string) => {
	const scopes: Record<string, Array<string>> = {}
	const words: Array<string> = []
	for (const word of query.trim().split(/\s+/u)) {
		const match = /^([a-z]+:)(.+)$/u.exec(word)
		if (match === null) {
			if (word !== "") words.push(word)
			continue
		}
		;(scopes[match[1]!] ??= []).push(match[2]!)
	}
	return { text: words.join(" "), scopes }
}

export const SearchResult = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	href: Schema.optional(Schema.String),
	/** a line of the match in context */
	snippet: Schema.optional(Schema.String),
	/** where it lives: "Engineering › Specs" */
	path: Schema.optional(Schema.String),
	/** The source label, such as "Pages" or "Messages". */
	source: Schema.optional(Schema.String),
	/** a quiet detail: "Edited 3 days ago", already formatted by the app */
	meta: Schema.optional(Schema.String),
	glyph: Schema.optional(Glyph),
})
export type SearchResult = typeof SearchResult.Type

export const SearchSource = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	count: Schema.optional(Schema.Number),
})
export type SearchSource = typeof SearchSource.Type

export const SearchAnswer = /* @__PURE__ */ Schema.Struct({
	/** an answer is a run: it streams while running, then ends with a RunStatus word */
	status: Schema.Literals(["streaming", ...RunStatus.pick(["succeeded", "failed", "refused"]).literals]),
	/** Markdown, with `[n]` markers naming citations */
	text: Schema.String,
	citations: Schema.Array(Citation),
	/** why it failed or was refused, or a note under a done answer */
	notice: Schema.optional(Schema.String),
})
export type SearchAnswer = typeof SearchAnswer.Type

/** A token that narrows a search, with the values it offers: `from:` and the people. */
export const SearchScope = /* @__PURE__ */ Schema.Struct({
	/** typed in the query: "from:", "in:", "has:" */
	token: Schema.String,
	/** the button's words: "From", "In", "Has file" */
	label: Schema.String,
	values: Schema.Array(Schema.Struct({ value: Schema.String, label: Schema.String })),
})
export type SearchScope = typeof SearchScope.Type

/** The scope token being typed at the end of the draft, and what's typed after it. */
export const scopeAtEnd = (draft: string, scopes: ReadonlyArray<SearchScope>) => {
	const last = /(?:^|\s)([a-z]+:)(\S*)$/u.exec(draft)
	if (last === null) return undefined
	const scope = scopes.find((s) => s.token === last[1])
	return scope === undefined ? undefined : { scope, typed: last[2]!.toLowerCase() }
}

export const SearchProps = /* @__PURE__ */ Schema.Struct({
	/** the query the results are for */
	query: Schema.String,
	/** the results for `query`, best first */
	results: Schema.Array(SearchResult),
	/** whether the results are being fetched (`loading` shows placeholders) or are in (`ready`) */
	status: Schema.Literals(["idle", "loading", "ready"]),
	/** every match, when there are more than shown */
	total: Schema.optional(Schema.Number),
	/** where results can come from, shown as filters: Issues, Docs, People */
	sources: Schema.optional(Schema.Array(SearchSource)),
	/** the sources filtered to; none means all */
	selected: Schema.optional(Schema.Array(Schema.String)),
	/** an AI answer to the query, streamed in, with its citations */
	answer: Schema.optional(Schema.NullOr(SearchAnswer)),
	/** what the asker may do: "ask" asks for an AI answer (plan, role and setting allowing) */
	can: Schema.optional(Can(["ask"])),
	/** the search field's accessible name; "Search" by default */
	label: Schema.optional(Schema.String),
	/** the field's placeholder; "Search…" by default */
	placeholder: Schema.optional(Schema.String),
	/** put the cursor in the field when it shows: for a page that is only search */
	autoFocus: Schema.optional(Schema.Boolean),
	/** shown before anything is typed */
	hint: Schema.optional(Schema.String),
	/**
	 * the person's recent searches, latest first: listed before anything is typed, and picking one
	 * searches it again. The app keeps them, from `RequestedSearch`.
	 */
	recent: Schema.optional(Schema.Array(Schema.String)),
	/** the locale counts and dates are written in, such as "en-US"; the browser's by default */
	locale: Schema.optional(Schema.String),
	/** this search's id for agents, unique on the page */
	agentId: Schema.optional(Schema.String),
	/** tokens that narrow the search: from:, in:, has: */
	scopes: Schema.optional(Schema.Array(SearchScope)),
	/** give each run of results from one source a heading (send them sorted by source) */
	grouped: Schema.optional(Schema.Boolean),
})
export type SearchProps = typeof SearchProps.Type

/** The recent searches listed while the field is empty, as option ids. */
export const RECENT = "recent:"
export const RECENT_LIMIT = 5
export const recentOf = (props: SearchProps, draft: string) =>
	draft.trim() === "" && props.query.trim() === ""
		? [...new Set((props.recent ?? []).map((q) => q.trim()).filter((q) => q !== ""))].slice(0, RECENT_LIMIT)
		: []

export const resultVisible = (props: SearchProps, id: string) =>
	props.query.trim() !== "" && props.results.some((result) => result.id === id)

export const SearchEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the query or the source filter changed: the app fetches results */
	RequestedSearch: { query: Schema.String, sources: Schema.Array(Schema.String) },
	/** a result was opened, by Enter or a click: the app goes there */
	RequestedOpen: { id: Schema.String },
	/** the person asked for an AI answer to the query */
	RequestedAsk: { query: Schema.String },
	/** the person stopped the answer being written */
	RequestedStop: {},
})

/** "all" for every source */
export const ALL = "all"

/** "1 result", "12 results" */
export const countText = (count: number, locale: string | undefined) => {
	const n = new Intl.NumberFormat(locale).format(count)
	return new Intl.PluralRules(locale).select(count) === "one" ? `${n} result` : `${n} results`
}

/** The sources a filter button leaves: All clears them, another turns its own on or off. */
export const toggledSources = (selected: ReadonlyArray<string>, id: string) =>
	id === ALL ? [] : selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]

/** The draft with a scope token added at its end: "launch from:". */
export const withScope = (draft: string, token: string) => {
	const trimmed = draft.trimEnd()
	return `${trimmed}${trimmed === "" ? "" : " "}${token}`
}

/** The draft with the scope being typed at its end given a value: "launch from:@maya ". */
export const withScopeValue = (draft: string, value: string) => `${draft.replace(/([a-z]+:)\S*$/u, `$1${value}`)} `

export const SearchMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedQuery: { query: Schema.String },
	/** Enter in the field, return on a phone, or an agent */
	SubmittedQuery: { query: Schema.String },
	ToggledSource: { id: Schema.String },
	OpenedResult: { id: Schema.String },
	ClickedRecent: { query: Schema.String },
	ClickedAsk: {},
	ClickedStop: {},
	ClickedScope: { token: Schema.String },
	ClickedScopeValue: { value: Schema.String },
})

const { t } = labels({ ...searchLabels, ...runsLabels })

/** A keyboard command always refers to the current query. Never offer stale results while a
 * replacement request is pending, including when a scope token hasn't been submitted yet. */
export const searchCommands = (h: LabelOwner, props: SearchProps, draft: string) => {
	const commands: Array<{ value: string; label: string; description?: string | undefined; message: typeof SearchMessage.Type; selected?: boolean }> = []
	const scopes = props.scopes ?? []
	const typing = scopeAtEnd(draft, scopes)
	if (typing) {
		for (const item of typing.scope.values) if ([item.value, item.label].some((word) => word.toLowerCase().includes(typing.typed))) {
			commands.push({ value: `value:${item.value}`, label: `${typing.scope.label}: ${item.label}`, message: SearchMessage.ClickedScopeValue({ value: item.value }) })
		}
	}
	const selected = props.selected ?? []
	const fresh = props.query.trim() !== "" && draft.trim() === props.query.trim()
	const ready = fresh && props.status === "ready"
	const answer = fresh ? props.answer : undefined
	if (answer?.status === "streaming") commands.push({ value: "stop", label: t(h, "search.stop"), message: SearchMessage.ClickedStop() })
	for (const query of recentOf(props, draft)) commands.push({ value: `recent:${query}`, label: query, description: t(h, "search.recentSearches"), message: SearchMessage.ClickedRecent({ query }) })
	if (ready) for (const result of props.results) commands.push({ value: `result:${result.id}`, label: result.title,
		description: [result.source, result.path, result.snippet, result.meta].filter(Boolean).join(" · "), message: SearchMessage.OpenedResult({ id: result.id }) })
	if (fresh && allows(props.can, "ask") && (!answer || answer.status === "failed" || answer.status === "succeeded")) commands.push({ value: "ask",
		label: answer ? t(h, "search.askAgain") : t(h, "search.askAiAboutQuery", { query: props.query }), message: SearchMessage.ClickedAsk() })
	if (props.sources?.length) for (const source of [{ id: ALL, label: t(h, "runs.all"), count: undefined }, ...props.sources]) commands.push({
		value: `source:${source.id}`, label: source.label, selected: source.id === ALL ? selected.length === 0 : selected.includes(source.id),
		description: source.count === undefined ? undefined : String(source.count), message: SearchMessage.ToggledSource({ id: source.id }) })
	if (!typing) for (const scope of scopes) commands.push({ value: `scope:${scope.token}`, label: scope.token, description: scope.label,
		message: SearchMessage.ClickedScope({ token: scope.token }) })
	const status = ready ? props.results.length ? countLabel(h, props.total ?? props.results.length, "result", props.locale)
		: t(h, "search.noResultsForQuery", { query: props.query }) : props.status === "loading" ? t(h, "search.searching") : props.hint
	return { commands, answer, status, label: props.label ?? t(h, "search.search"), placeholder: props.placeholder ?? t(h, "search.search") }
}

const SearchDefinition = /* @__PURE__ */ Component.define({
	name: "Search",
	props: SearchProps,
	model: Schema.Struct({ draft: Schema.String }),
	message: SearchMessage,
	events: SearchEvents,
	// the browser's styles come from the cascade; native reads the theme its provider shares
	reads: { locale: localeSource, theme: themeSource },
})

/** The search with no view: `Html.component(SearchLogic)` and `Native.component(SearchLogic)` draw it. */
export const SearchLogic = SearchDefinition.logic({
	init: ($) => ({ draft: $.props.query }),
	update: {
		UpdatedQuery: ($, { query }) => $.evolve({ draft: query }).emit(SearchEvents.RequestedSearch({ query, sources: $.props.selected ?? [] })),
		SubmittedQuery: ($, { query }) => $.evolve({ draft: query }).emit(SearchEvents.RequestedSearch({ query, sources: $.props.selected ?? [] })),
		ClickedRecent: ($, { query }) => $.evolve({ draft: query }).emit(SearchEvents.RequestedSearch({ query, sources: $.props.selected ?? [] })),
		ToggledSource: ($, { id }) => $.emit(SearchEvents.RequestedSearch({ query: $.model.draft, sources: toggledSources($.props.selected ?? [], id) })),
		OpenedResult: ($, { id }) => (resultVisible($.props, id) ? $.emit(SearchEvents.RequestedOpen({ id })) : $.model),
		ClickedAsk: ($) => (allows($.props.can, "ask") ? $.emit(SearchEvents.RequestedAsk({ query: $.props.query })) : $.model),
		ClickedStop: ($) => $.emit(SearchEvents.RequestedStop()),
		ClickedScope: ($, { token }) => $.evolve({ draft: withScope($.model.draft, token) }),
		ClickedScopeValue: ($, { value }) => {
			const query = withScopeValue($.model.draft, value)
			return $.evolve({ draft: query }).emit(SearchEvents.RequestedSearch({ query: query.trim(), sources: $.props.selected ?? [] }))
		},
	},
})
