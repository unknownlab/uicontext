import { notificationEditor } from "../NotificationSettings.ts"
import { DesktopCheckbox } from "./Checkbox.ts"
import { DesktopRadioGroup } from "./RadioGroup.ts"

export const DesktopNotificationSettings = notificationEditor(DesktopCheckbox, DesktopRadioGroup)
