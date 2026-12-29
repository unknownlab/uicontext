import { closeTab, moveTab, TabStrip } from "../../../src/native/TabStrip.ts"
import { screen } from "../demo.ts"

const initial = [{ id: "home", label: "Home", closable: false }, { id: "notes", label: "Notes", dirty: true }, { id: "readme", label: "Readme" }]
export default screen((h, s) => {
	const state = s.get("tabs", { tabs: initial, current: "notes" })
	return TabStrip(h, { props: { ...state, label: "Documents" }, onEmit: {
		RequestedSelect: ({ id }) => s.to("tabs", { ...state, current: id }),
		RequestedMove: ({ id, index }) => s.to("tabs", { ...state, tabs: moveTab(state.tabs, id, index) }),
		RequestedClose: ({ id }) => s.to("tabs", closeTab(state.tabs, id, state.current)),
		RequestedNew: () => undefined,
	} })
})
