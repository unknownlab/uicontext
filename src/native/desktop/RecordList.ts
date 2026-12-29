import type * as Native from "@effect/ui-native/Native"
import type { RecordListProps } from "../../RecordList.core.ts"
import type { RecordOptions } from "../DataGrid.ts"
import { desktopRecords } from "./DataGrid.ts"

export const DesktopRecordList = <M>(h: Native.H<M>, props: RecordListProps, options: RecordOptions<M>) => desktopRecords(h, { kind: "list", props }, options)
