import { Schema } from "effect"

export const NavigationMenuLink = /* @__PURE__ */ Schema.Struct({
	label: Schema.String,
	href: Schema.String,
	/** a line under the label in a panel: what's there */
	description: Schema.optional(Schema.String),
})
export type NavigationMenuLink = typeof NavigationMenuLink.Type

export const NavigationMenuItem = /* @__PURE__ */ Schema.Union([
	Schema.TaggedStruct("Link", { label: Schema.String, href: Schema.String }),
	Schema.TaggedStruct("Group", {
		/** names the panel */
		value: Schema.String,
		label: Schema.String,
		links: Schema.Array(NavigationMenuLink),
		/** one or two columns of links; two once there are more than four by default */
		columns: Schema.optional(Schema.Literals([1, 2])),
	}),
])
export type NavigationMenuItem = typeof NavigationMenuItem.Type

export const NavigationMenuProps = /* @__PURE__ */ Schema.Struct({
	/** the landmark's name: "Main", "Docs" */
	label: Schema.String,
	items: Schema.Array(NavigationMenuItem),
	/** the href of the page showing */
	current: Schema.optional(Schema.String),
})
export type NavigationMenuProps = typeof NavigationMenuProps.Type
