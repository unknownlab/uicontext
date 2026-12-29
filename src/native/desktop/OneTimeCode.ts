import { verificationSlots } from "../OneTimeCode.ts"
import { desktop } from "../tokens.ts"

/** A single redacted editor receives the whole paste; the boxes are not separate tab stops. */
export const DesktopOneTimeCode = verificationSlots(desktop.field)
