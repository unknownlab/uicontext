import type { LabelOwner } from "../locale/labels.ts"
import { type TrashListOptions, trashRows } from "../RecordRecovery.ts"
import { recoveryItems } from "./RecordRecovery.ts"

export { RecoveryList as TrashList } from "./RecordRecovery.ts"
export type { TrashListOptions } from "../RecordRecovery.ts"
export const trashItems = <M>(h: LabelOwner, options: TrashListOptions<M>) => recoveryItems(options.label, trashRows(h, options))
