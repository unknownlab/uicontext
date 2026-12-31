import "../../src/native/polyfills.ts"
import { Button } from "../../src/native/Button.ts"
import { Checkbox } from "../../src/native/Checkbox.ts"
import { Switch } from "../../src/native/Switch.ts"
import { TextField } from "../../src/native/TextField.ts"
import { catalog } from "../shared/catalog.ts"
import { RadioGroup } from "../../src/native/RadioGroup.ts"
import { Rating } from "../../src/native/Rating.ts"
import { SegmentedControl } from "../../src/native/SegmentedControl.ts"
import { Detail } from "../../src/native/Detail.ts"
import { FieldRows } from "../../src/native/Fields.ts"
import { PropertyPickers } from "../../src/native/PropertyPickers.ts"
import { RecordList } from "../../src/native/RecordList.ts"
import { Msg, register } from "../shared/gallery.ts"
import { detailProps, inspectProps, listProps, pickerProps } from "../shared/work.ts"

import { CommandMenu } from "../../src/native/CommandMenu.ts"
import { SplitView } from "../../src/native/SplitView.ts"
import { Tabs } from "../../src/native/Tabs.ts"
import { Breadcrumbs } from "../../src/native/Breadcrumbs.ts"
import { Pagination } from "../../src/native/Pagination.ts"
import { Menu } from "../../src/native/Menu.ts"
import { Autocomplete } from "../../src/native/Autocomplete.ts"
import { Slider } from "../../src/native/Slider.ts"
import { RepeatingFields } from "../../src/native/RepeatingFields.ts"
import { Combobox } from "../../src/native/Picker.ts"
import { DatePicker } from "../../src/native/DatePicker.ts"
import { DateRangePicker } from "../../src/native/DateRangePicker.ts"
import { TimePicker } from "../../src/native/TimePicker.ts"
import { ConfirmDialog } from "../../src/native/Dialog.ts"
import { Popover } from "../../src/native/Popover.ts"
import { ContextMenu } from "../../src/native/ContextMenu.ts"
import { DataGrid } from "../../src/native/DataGrid.ts"

import { PickedFiles } from "../../src/native/FilePicker.ts"
import { templates } from "../shared/templates.ts"

register(catalog("native"), {
	files: (h, { files }) => [PickedFiles(h, { files, label: "Draft export" }), Button(h, { label: "Toggle preview", onPress: Msg.Preview() })],
	app: (h, id) => {
		const screen = Object.entries(templates).find(([name]) => name === id)?.[1]
		return screen?.(h, { onEmit: () => Msg.Back() })
	},
	split: SplitView, palette: CommandMenu, tabs: Tabs, crumbs: Breadcrumbs, pagination: Pagination, menu: Menu,
	autocomplete: Autocomplete, slider: Slider, repeating: RepeatingFields, combo: Combobox,
	date: DatePicker, range: DateRangePicker, time: TimePicker, confirm: ConfirmDialog,
	trigger: (h, props, press) => Button(h, { label: props.label, onPress: press }), context: ContextMenu, popover: Popover, grid: DataGrid,
	radio: RadioGroup, rating: Rating, segments: SegmentedControl,
	list: (h, { work }) => h.view.style({ height: 240 }).children(RecordList(h, { props: listProps(work),
		onEmit: (e) => e._tag === "RequestedOpen" ? Msg.Select({ id: e.item }) : undefined })),
	form: (h, { work }) => {
		const row = work.draft
		if (!row) return null
		const change = ({ key, value }: { key: string, value: unknown }) => Msg.Change({ key, value: typeof value === "string" ? value : "" })
		return [Detail(h, { props: detailProps(row), onEmit: (e) => e._tag === "RequestedEdit" ? change(e) : undefined }),
			PropertyPickers(h, { props: pickerProps(row), onEmit: { RequestedChange: change } }), FieldRows(h, inspectProps(row))]
	},
	button: Button, checkbox: Checkbox, toggle: Switch, search: TextField,
}, true)
