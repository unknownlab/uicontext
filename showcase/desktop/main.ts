import "../../src/native/polyfills.ts"
import { DesktopButton } from "../../src/native/desktop/Button.ts"
import { DesktopCheckbox } from "../../src/native/desktop/Checkbox.ts"
import { DesktopSwitch } from "../../src/native/desktop/Switch.ts"
import { DesktopField } from "../../src/native/desktop/TextField.ts"
import { catalog } from "../shared/catalog.ts"
import { register } from "../shared/gallery.ts"

register(catalog("desktop", ["switch-desktop", "checkbox-desktop", "button-desktop"]), {
	button: DesktopButton, checkbox: DesktopCheckbox, toggle: DesktopSwitch, search: DesktopField,
})
