import type * as Native from "@effect/ui-native/Native"
import { type TrashListOptions, trashRows } from "../../RecordRecovery.ts"
import { recoveryList } from "./RecordRecovery.ts"

export type { TrashListOptions } from "../../RecordRecovery.ts"
export const DesktopTrashList = <M>(h: Native.H<M>, options: TrashListOptions<M>) => recoveryList(h, options.label, trashRows(h, options))
