import "../../src/native/polyfills.ts"
import { Button } from "../../src/native/Button.ts"
import { Checkbox } from "../../src/native/Checkbox.ts"
import { Switch } from "../../src/native/Switch.ts"
import { TextField } from "../../src/native/TextField.ts"
import { catalog } from "../shared/catalog.ts"
import { register } from "../shared/gallery.ts"

register(catalog("native", ["switch-native", "checkbox-native", "button-native"]), {
	button: Button, checkbox: Checkbox, toggle: Switch, search: TextField,
}, true)
