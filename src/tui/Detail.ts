import { detailPane, type DetailIntent, type DetailState } from "../keyboard/DetailControls.ts"
import type { DetailProps } from "../Detail.core.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { scoped } from "../keyboard/PropertyControls.ts"
import { Contact } from "./Contact.ts"
import { paneItems } from "./PropertyPickers.ts"

export { detailState, detailStep, detailShortcut, DetailIntent, DetailState } from "../keyboard/DetailControls.ts"
export const detailItems = <M>(h: LabelOwner, props: DetailProps, state: DetailState, send: (intent: DetailIntent) => M) =>
	paneItems(h, detailPane(props, state), (command) => send(scoped(state, command)))
export const Detail = Contact
