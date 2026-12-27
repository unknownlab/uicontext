import { breadcrumbView } from "../Breadcrumbs.ts"
import { DesktopButton } from "./Button.ts"

export { BreadcrumbStep, BreadcrumbsProps, BreadcrumbsEvents } from "../../Breadcrumbs.core.ts"
export const DesktopBreadcrumbs = breadcrumbView(DesktopButton)
