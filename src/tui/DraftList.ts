import type { LabelOwner } from "../locale/labels.ts"
import { type DraftListOptions, draftRows } from "../RecordRecovery.ts"
import { recoveryItems } from "./RecordRecovery.ts"

export { RecoveryList as DraftList } from "./RecordRecovery.ts"
export type { DraftListOptions } from "../RecordRecovery.ts"
export const draftItems = <M>(h: LabelOwner, options: DraftListOptions<M>) => recoveryItems(options.label, draftRows(h, options))
