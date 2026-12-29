import { transferQueue } from "../UploadQueue.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopProgress } from "./Progress.ts"

export const DesktopUploadQueue = transferQueue(DesktopButton, DesktopProgress)
