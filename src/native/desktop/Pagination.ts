import type * as Native from "@effect/ui-native/Native"
import type { PaginationOptions } from "../../Pagination.core.ts"
import { Pagination } from "../Pagination.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopPagination = <M>(h: Native.H<M>, options: PaginationOptions<M>) => Pagination(h, options, DesktopButton)
