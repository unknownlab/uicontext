import * as Native from "@effect/ui-native/Native"
import { SearchListLogic, SearchListMessage as Msg, shownOf } from "../../SearchList.core.ts"
import { labels } from "../../locale/labels.ts"
import { searchLabels } from "../../locale/en/search.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(searchLabels)

/** An inline list stays open on blur. Only explicit picks change the owner's selection. */
export const DesktopSearchList = Native.component(SearchListLogic).make({
	view: (h, model) => {
		const props = h.props
		const items = shownOf(model, props).map((item) => ({ ...item, description: item.detail,
			label: item.key ? `${item.key} · ${item.label}` : item.label }))
		return Choices(h, {
			props: { id: props.agentId ?? "search-list", label: props.label, text: model.query, open: true,
				placeholder: props.placeholder ?? t(h, "search.search"), selected: props.selected == null ? [] : [props.selected],
				empty: props.empty ?? t(h, "search.noResultsForQuery", { query: model.query }), items, typed: null },
			onEmit: { Open: () => undefined, Close: () => undefined, Change: ({ text }) => Msg.Typed({ query: text }), Choose: ({ value }) => Msg.Picked({ value }) },
		})
	},
})
