import type * as Native from "@effect/ui-native/Native"
import { type DraftListOptions, draftRows } from "../../RecordRecovery.ts"
import { recoveryList } from "./RecordRecovery.ts"

export type { DraftListOptions } from "../../RecordRecovery.ts"
export const DesktopDraftList = <M>(h: Native.H<M>, options: DraftListOptions<M>) => recoveryList(h, options.label, draftRows(h, options))
