import "../../src/native/polyfills.ts"
import { DesktopButton } from "../../src/native/desktop/Button.ts"
import { DesktopCheckbox } from "../../src/native/desktop/Checkbox.ts"
import { DesktopSwitch } from "../../src/native/desktop/Switch.ts"
import { DesktopField } from "../../src/native/desktop/TextField.ts"
import { catalog } from "../shared/catalog.ts"
import { recordState } from "../../src/RecordControls.ts"
import { DesktopRadioGroup } from "../../src/native/desktop/RadioGroup.ts"
import { DesktopRating } from "../../src/native/desktop/Rating.ts"
import { DesktopSegmentedControl } from "../../src/native/desktop/SegmentedControl.ts"
import { DesktopDetail } from "../../src/native/desktop/Detail.ts"
import { DesktopRecordList } from "../../src/native/desktop/RecordList.ts"
import { DesktopPropertyPickers } from "../../src/native/desktop/PropertyPickers.ts"
import { registerDesktop } from "../shared/desktop-launcher.ts"
import { Msg, gallery } from "../shared/gallery.ts"
import { detailProps, listProps, pickerProps } from "../shared/work.ts"

import { DraftFiles } from "../shared/draft-files.ts"
import { Reply } from "../shared/reply.ts"
import { DesktopMenu } from "../../src/native/desktop/CommandMenu.ts"
import { DesktopSplitView } from "../../src/native/desktop/SplitView.ts"
import { DesktopTabs } from "../../src/native/desktop/Tabs.ts"
import { DesktopBreadcrumbs } from "../../src/native/desktop/Breadcrumbs.ts"
import { DesktopPagination } from "../../src/native/desktop/Pagination.ts"
import { DesktopActionMenu } from "../../src/native/desktop/Menu.ts"
import { DesktopAutocomplete } from "../../src/native/desktop/Autocomplete.ts"
import { DesktopSlider } from "../../src/native/desktop/Slider.ts"
import { DesktopRepeatingFields } from "../../src/native/desktop/RepeatingFields.ts"
import { DesktopCombobox } from "../../src/native/desktop/Picker.ts"
import { DesktopDatePicker } from "../../src/native/desktop/DatePicker.ts"
import { DesktopDateRangePicker } from "../../src/native/desktop/DateRangePicker.ts"
import { DesktopTimePicker } from "../../src/native/desktop/TimePicker.ts"
import { DesktopConfirmDialog, DesktopTrigger } from "../../src/native/desktop/Dialog.ts"
import { DesktopPopover } from "../../src/native/desktop/Popover.ts"
import { DesktopContextMenu } from "../../src/native/desktop/ContextMenu.ts"
import { DesktopDataGrid } from "../../src/native/desktop/DataGrid.ts"

const Components = gallery(catalog("desktop").filter((demo) => demo.category !== "Templates"), {
	files: (h, props) => DraftFiles(h, { props, onEmit: () => Msg.Preview() }),
	reply: (h) => Reply(h, {}),
	split: DesktopSplitView, palette: DesktopMenu, tabs: DesktopTabs, crumbs: DesktopBreadcrumbs, pagination: DesktopPagination, menu: DesktopActionMenu,
	autocomplete: DesktopAutocomplete, slider: DesktopSlider, repeating: DesktopRepeatingFields, combo: DesktopCombobox,
	date: DesktopDatePicker, range: DesktopDateRangePicker, time: DesktopTimePicker, confirm: DesktopConfirmDialog,
	trigger: (h, props, press) => DesktopTrigger(h, { props, onEmit: () => press }), context: DesktopContextMenu, popover: DesktopPopover,
	grid: DesktopDataGrid,
	radio: DesktopRadioGroup, rating: DesktopRating, segments: DesktopSegmentedControl,
	list: (h, { work }) => DesktopRecordList(h, listProps(work), {
		state: { ...recordState(), selected: [work.selected] },
		send: (intent) => intent.type === "open" ? Msg.Select({ id: intent.id }) : Msg.Back(),
	}),
	form: (h, { work, detail, picker }) => {
		const row = work.draft
		if (!row) return null
		return [!picker.draft && DesktopDetail(h, detailProps(row), detail, (intent) => Msg.Edit({ intent })),
			!detail.draft && DesktopPropertyPickers(h, pickerProps(row), picker, (intent) => Msg.Pick({ intent }))]
	},
	button: DesktopButton, checkbox: DesktopCheckbox, toggle: DesktopSwitch, search: DesktopField,
})

registerDesktop(Components)
