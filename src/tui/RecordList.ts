import type { RecordListProps } from "../RecordList.core.ts"
import type { RecordIntent, RecordState } from "../RecordControls.ts"
import { Contact } from "./Contact.ts"
import { recordItems } from "./DataGrid.ts"

export const listItems = <M>(props: RecordListProps, state: RecordState, send: (intent: RecordIntent) => M) => recordItems({ kind: "list", props }, state, send)
export const RecordList = Contact
