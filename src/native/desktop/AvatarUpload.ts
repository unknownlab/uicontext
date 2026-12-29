import { avatarEditor } from "../AvatarUpload.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopImageCrop } from "./ImageCrop.ts"

export const DesktopAvatarUpload = avatarEditor(DesktopButton, DesktopImageCrop)
