import type * as Native from "@effect/ui-native/Native"
import type { DataGridProps } from "../../DataGrid.core.ts"
import { recordEditor, type RecordOptions } from "../DataGrid.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"

export const desktopRecords = recordEditor(DesktopButton, (h, field) => DesktopField(h, field).ref(field.inputRef), false)
export const DesktopDataGrid = <M>(h: Native.H<M>, props: DataGridProps, options: RecordOptions<M>) => desktopRecords(h, { kind: "grid", props }, options)
