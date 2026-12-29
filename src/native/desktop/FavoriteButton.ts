import type * as Native from "@effect/ui-native/Native"
import { FavoriteButton, type FavoriteButtonOptions } from "../FavoriteButton.ts"
import { DesktopButton } from "./Button.ts"

/** Leave the star and the localized action name on the last accepted value until the owner updates. */
export const DesktopFavoriteButton = <M>(h: Native.H<M>, options: FavoriteButtonOptions<M> & {
	readonly disabled?: boolean
	readonly hovered?: boolean
	readonly onHover?: (over: boolean) => M
}) => FavoriteButton(h, options, (host, button, state) => DesktopButton(host, {
	...button, disabled: options.disabled, hovered: options.hovered, onHover: options.onHover,
}, state))
