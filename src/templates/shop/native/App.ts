import * as Native from "@effect/ui-native/Native"
import { KeyboardAvoidingView } from "@effect/ui-native/kit/KeyboardAvoidingView"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import { SafeArea } from "@effect/ui-native/kit/SafeArea"
import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Command, Component, Router, RouterStack, UiSchema } from "effect/ui"
import { topOf } from "../../../layout/stack.ts"
import { localeRead, localeSource } from "../../../native/Locale.ts"
import { Badge } from "../../../native/Badge.ts"
import { Button } from "../../../native/Button.ts"
import { InlineNotice } from "../../../native/InlineNotice.ts"
import { LayoutProvider, layoutOf, layoutSource } from "../../../native/Layout.ts"
import { Combobox } from "../../../native/Picker.ts"
import { ShowMore } from "../../../native/ShowMore.ts"
import { SwatchPicker } from "../../../native/SwatchPicker.ts"
import { TextField } from "../../../native/TextField.ts"
import { ThemeProvider, pressFeedback, themeOf, themeSource } from "../../../native/Theme.ts"
import { Reload } from "../../shared/Reload.ts"
import { BasketLine, countOf, Delivery, deliveryLabel, MOST, optionsOf, quantityOf, totalsOf, type Totals } from "../domain/Basket.ts"
import { PRODUCTS_PER_PAGE, searchOf, Sort, sortLabel } from "../domain/Catalog.ts"
import { priceText } from "../domain/Money.ts"
import { OrderDetails } from "../domain/Order.ts"
import { Category, categoryLabel, shop, stockOf, variantFor } from "../domain/Product.ts"
import { ShopRoute, catalogRoute } from "../routes.ts"
import { GetBasket } from "../queries/GetBasket.ts"
import { GetProduct } from "../queries/GetProduct.ts"
import { GetOrder } from "../queries/GetOrder.ts"
import { ListProducts } from "../queries/ListProducts.ts"
import { ShopLive } from "../services/Shop.ts"
import { AddToBasket, PlaceOrder, RemoveFromBasket, SetQuantity } from "../writes.ts"
import { Checkout, Draft, Field, detailsOf, initialDetails } from "./Checkout.ts"
import { ProductArt } from "./ProductArt.ts"

const Props = /* @__PURE__ */ Schema.Struct({ stack: RouterStack.Stack(ShopRoute) })
const State = /* @__PURE__ */ Schema.Struct({
	...Props.fields, quantity: Schema.Int, draft: Draft, validate: Schema.Boolean, pending: Schema.NullOr(Schema.Literals(["edit", "order"])),
	refusal: Schema.NullOr(Schema.String), query: Schema.String,
})
const Msg = /* @__PURE__ */ UiSchema.TaggedEnum({
	Navigated: { navigation: RouterStack.Navigation(ShopRoute) }, Go: { route: ShopRoute }, Change: { route: ShopRoute }, Back: {},
	Typed: { text: Schema.String }, More: {}, Retry: {}, Count: { quantity: Schema.Int }, Add: { line: BasketLine },
	Quantity: { variant: Schema.String, quantity: Schema.Int }, Remove: { variant: Schema.String }, Saved: {}, Refused: { reason: Schema.String }, Dismiss: {},
	Field: { field: Field, value: Schema.String }, Country: { value: Schema.String }, Delivery: { value: Schema.String }, Order: {}, Ordered: { id: Schema.String },
})
const go = (route: ShopRoute) => Msg.Go({ route })
const change = (route: ShopRoute) => Msg.Change({ route })
const queryOf = (route: ShopRoute) => route._tag === "Catalog" ? route.search.q ?? "" : ""
const failed = (error: { readonly _tag: string; readonly reason?: string }) => Msg.Refused({ reason: error.reason ?? "Couldn’t reach the shop. Try again." })
const edited = { onSuccess: () => Msg.Saved(), onFailure: failed }
const option = (value: string, label: string) => ({ value, label, glyph: { _tag: "Text" as const, text: "" } })

// One owner for basket edits and order submission across the stack. The queries, optimistic
// patches, stock checks and receipt all use the same Shop instance as on the Web.
const Store = Native.component({
	name: "ShopStore", props: Props, model: State, message: Msg,
	reads: { theme: themeSource, layout: layoutSource, locale: localeSource },
	queries: {
		basket: { query: GetBasket, args: () => ({}) },
		products: { query: ListProducts, args: ({ model }) => {
			const route = topOf(model.stack)
			return route._tag === "Catalog" ? searchOf(route.search) : undefined
		} },
		product: { query: GetProduct, args: ({ model }) => {
			const route = topOf(model.stack)
			return route._tag === "Product" ? { id: route.params.id } : undefined
		} },
		order: { query: GetOrder, args: ({ model }) => {
			const route = topOf(model.stack)
			return route._tag === "Order" ? { id: route.params.id } : undefined
		} },
	},
}).make({
	init: ({ props }) => ({ stack: props.stack, quantity: 1, draft: initialDetails, validate: false, pending: null, refusal: null, query: queryOf(topOf(props.stack)) }),
	subscriptions: ({ model }) => [RouterStack.subscription(ShopRoute, model.stack, (navigation) => Msg.Navigated({ navigation }))],
	update: {
		Navigated: ($, { navigation }) => {
			const stack = RouterStack.follow(ShopRoute, $.model.stack, navigation)
			return $.evolve({ stack, query: queryOf(topOf(stack)), quantity: 1 })
		},
		Back: ($) => $.run(Router.Back.make().pipe(Command.asNoop)),
		Go: ($, { route }) => $.run(Router.push(ShopRoute, route).pipe(Command.asNoop)),
		Change: ($, { route }) => $.run(Router.replace(ShopRoute, route).pipe(Command.asNoop)),
		Typed: ($, { text }) => $.evolve({ query: text }),
		More: ($) => $.loadMore("products"), Retry: ($) => $.run(Reload.make()),
		Count: ($, { quantity }) => $.evolve({ quantity: Math.max(1, Math.min(MOST, quantity)) }),
		Add: ($, { line }) => $.model.pending || line.quantity < 1 || line.quantity > Math.min(MOST, line.left) ? $.model :
			$.evolve({ pending: "edit", refusal: null }).run(AddToBasket.make({ line }).pipe(Command.match(edited))),
		Quantity: ($, { variant, quantity }) => $.model.pending || quantity < 1 || quantity > MOST ? $.model :
			$.evolve({ pending: "edit", refusal: null }).run(SetQuantity.make({ variant, quantity }).pipe(Command.match(edited))),
		Remove: ($, { variant }) => $.model.pending ? $.model : $.evolve({ pending: "edit", refusal: null }).run(RemoveFromBasket.make({ variant }).pipe(Command.match(edited))),
		Saved: ($) => $.evolve({ pending: null, quantity: 1 }),
		Refused: ($, { reason }) => $.evolve({ pending: null, refusal: reason }), Dismiss: ($) => $.evolve({ refusal: null }),
		Field: ($, { field, value }) => $.model.pending ? $.model : $.evolve({ draft: (draft) => ({ ...draft, [field]: value }) }),
		Country: ($, { value }) => $.model.pending || !Schema.is(OrderDetails.fields.country)(value) ? $.model : $.evolve({ draft: (draft) => ({ ...draft, country: value }) }),
		Delivery: ($, { value }) => $.model.pending || !Schema.is(Delivery)(value) ? $.model : $.evolve({ draft: (draft) => ({ ...draft, delivery: value }) }),
		Order: ($) => {
			if ($.model.pending || topOf($.model.stack)._tag !== "Checkout") return $.model
			const details = detailsOf($.model.draft)
			if (!details) return $.evolve({ validate: true })
			return $.evolve({ pending: "order", refusal: null }).run(PlaceOrder.make({ details }).pipe(Command.match({ onSuccess: (id) => Msg.Ordered({ id }), onFailure: failed })))
		},
		Ordered: ($, { id }) => $.evolve({ pending: null, draft: initialDetails, validate: false, refusal: null })
			.run(Router.replace(ShopRoute, ShopRoute.Order({ params: { id } })).pipe(Command.asNoop)),
	},
	view: (h, model) => {
		const t = themeOf(h)
		const locale = localeRead(h)?.locale ?? "en-US"
		const price = (amount: number) => priceText(amount, locale)
		const route = topOf(model.stack)
		const busy = model.pending !== null
		const { products, product, basket, order } = h.queries
		const cart = AsyncResult.isSuccess(basket) ? basket.value : undefined
		const gap = t.space.md
		const row = { flexDirection: "row", alignItems: "center", gap: t.space.sm, flexWrap: "wrap" } as const
		const card = { backgroundColor: t.color.raised, padding: gap, borderRadius: t.corner.card, gap: t.space.sm } as const
		const heading = (text: string) => h.text.prop("role", "heading").style({ ...t.type.pageTitle, color: t.color.fg }).children(text)
		const text = (words: string) => h.text.style({ ...t.type.body, color: t.color.fg }).children(words)
		const hint = (words: string) => h.text.style({ ...t.type.meta, color: t.color.muted }).children(words)
		const home = Button(h, { label: "Shop", onPress: change(catalogRoute()) })
		const pending = (failure: boolean, what: string) => failure ? InlineNotice(h, { tone: "danger", text: `Couldn’t load ${what}.`, action: Button(h, { label: "Try again", onPress: Msg.Retry() }) })
			: h.text.prop("role", "status").style({ ...t.type.body, color: t.color.muted }).children(`Loading ${what}…`)
		const totals = (sum: Totals) => h.view.style(card).children(text(`Subtotal  ${price(sum.subtotal)}`), text(`Delivery  ${price(sum.delivery)}`),
			h.text.prop("testID", "shop-total").prop("accessibilityLiveRegion", "polite").style({ ...t.type.section, color: t.color.fg }).children(`Total  ${price(sum.total)}`))
		const line = (l: BasketLine, editable: boolean) => h.view.key(l.variant).style(card).children(
			h.view.style(row).children(ProductArt(h, l.art, l.color, 60), h.view.style({ flex: 1 }).children(text(l.name), hint(optionsOf(l)), text(`${l.quantity} × ${price(l.price)}`))),
			editable && l.quantity > l.left && InlineNotice(h, { tone: "danger", text: l.left === 0 ? "Sold out" : `Only ${l.left} left` }),
			editable && h.view.style(row).children(
				Button(h, { label: "−", accessibilityLabel: `One less ${l.name}`, disabled: busy || l.quantity <= 1, onPress: Msg.Quantity({ variant: l.variant, quantity: l.quantity - 1 }) }),
				text(String(l.quantity)),
				Button(h, { label: "+", accessibilityLabel: `One more ${l.name}`, disabled: busy || l.quantity >= Math.min(l.left, MOST), onPress: Msg.Quantity({ variant: l.variant, quantity: l.quantity + 1 }) }),
				Button(h, { label: "Remove", accessibilityLabel: `Remove ${l.name}, ${optionsOf(l)}`, emphasis: "ghost", disabled: busy, onPress: Msg.Remove({ variant: l.variant }) }),
			),
		)
		const page = ShopRoute.match(route, {
			Catalog: ({ search }) => {
				const { category, sort } = searchOf(search)
				const found = AsyncResult.isSuccess(products) ? products.value : undefined
				const total = found?.pages[0]?.total
				const wide = layoutOf(h).width >= 680
				const submit = change(catalogRoute({ ...search, q: model.query }))
				return h.view.style({ gap }).children(
					heading(category ? categoryLabel[category] : "Everything"),
					h.view.style({ ...row, alignItems: "flex-end" }).children(
						h.view.style({ flex: 1 }).children(TextField(h, { testID: "shop-search", label: "Search the shop", value: model.query, returnKey: "search", autoCorrect: false, onChange: (text) => Msg.Typed({ text }), onSubmit: submit })),
						Button(h, { label: "Search", onPress: submit, tone: "accent" }),
					),
					h.view.style(row).children([null, ...Category.literals].map((id) => Button(h, { label: id ? categoryLabel[id] : "All", size: "sm", tone: category === id ? "accent" : "neutral",
						onPress: change(catalogRoute({ ...search, q: model.query, category: id ?? undefined })) }, { selected: category === id }).key(id ?? "all"))),
					Combobox(h, { key: "sort", props: { name: "Sort by", options: Sort.literals.map((value) => option(value, sortLabel[value])), selected: sort, empty: option("", "Sort by") },
						onEmit: { RequestedChange: ({ value }) => change(catalogRoute({ ...search, q: model.query, sort: Schema.is(Sort)(value) ? value : undefined })) } }),
					!found ? pending(AsyncResult.isFailure(products), "products") : found.items.length === 0
						? h.view.style(card).children(text(search.q || category ? "No matching products" : "The shelves are empty"), Button(h, { label: "Show everything", onPress: change(catalogRoute()) }))
						: h.view.style({ ...row, alignItems: "stretch", justifyContent: "space-between" }).children(found.items.map((p) =>
							Pressable(h, { onPress: go(ShopRoute.Product({ params: { id: p.id }, search: {} })), props: pressFeedback({ opacity: t.state.pressed }) })
								.key(p.id).style({ ...card, width: wide ? "48%" : "100%", flexDirection: "row", alignItems: "center" })
								.prop("role", "button").prop("testID", `product-${p.id}`).prop("accessibilityLabel", `${p.name}, ${price(p.price)}, ${stockOf(p.left).text}`)
								.children(ProductArt(h, p.art, p.colors[0], 80), h.view.style({ flex: 1, gap: t.space.xs }).children(text(p.name), hint(p.blurb), text(price(p.price)), p.left === 0 && Badge(h, { label: "Sold out", tone: "danger" }))),
						)),
					found?.more._tag === "Failed" && InlineNotice(h, { text: "Couldn’t load more products. Try again.", tone: "danger" }),
					found && found.items.length > 0 && ShowMore(h, { shown: found.items.length, total, step: PRODUCTS_PER_PAGE, noun: "product", loading: found.more._tag === "Loading" || AsyncResult.isWaiting(products), onMore: Msg.More() }),
				)
			},
			Product: ({ params, search }) => {
				if (!AsyncResult.isSuccess(product) || product.value.id !== params.id) return pending(AsyncResult.isFailure(product), "this product")
				const p = product.value
				const variant = variantFor(p, search)
				const color = p.colors.find((c) => c.id === variant?.color)
				if (!variant || !color) return InlineNotice(h, { text: "This product has no available options." })
				const stock = stockOf(variant.left)
				const remaining = Math.min(variant.left, MOST) - (cart ? quantityOf(cart, variant.id) : 0)
				const update = (color: string, size?: string) => change(ShopRoute.Product({ params, search: { color, ...(size ? { size } : {}) } }))
				return h.view.style({ gap }).children(
					h.view.style({ alignItems: "center" }).children(ProductArt(h, p.art, color, 180)), heading(p.name), text(price(p.price)), text(p.about),
					SwatchPicker(h, { label: `Color: ${color.name}`, swatches: p.colors, value: color.value, onChange: (value) => update(p.colors.find((c) => c.value === value)?.id ?? color.id, variant.size ?? undefined) }),
					p.sizes.length > 0 && h.view.style(row).children(p.sizes.map((size) => Button(h, { label: size, tone: variant.size === size ? "accent" : "neutral", onPress: update(color.id, size) }, { selected: variant.size === size }).key(size))),
					h.view.style(row).children(Badge(h, { label: stock.text, tone: stock.tone }),
						Button(h, { label: "−", accessibilityLabel: "Decrease quantity", disabled: busy || model.quantity <= 1, onPress: Msg.Count({ quantity: model.quantity - 1 }) }),
						text(String(model.quantity)), Button(h, { label: "+", accessibilityLabel: "Increase quantity", disabled: busy || model.quantity >= remaining, onPress: Msg.Count({ quantity: model.quantity + 1 }) })),
					!cart && pending(AsyncResult.isFailure(basket), "your basket"),
					Button(h, { label: "Add to basket", testID: "shop-add", tone: "accent", disabled: !cart || remaining < model.quantity, busy, onPress: Msg.Add({ line: {
						variant: variant.id, product: p.id, name: p.name, art: p.art, color, size: variant.size, quantity: model.quantity, price: p.price, left: variant.left,
					} }) }),
					p.facts.map(({ term, value }) => text(`${term}: ${value}`).key(term)),
				)
			},
			Basket: () => !cart ? pending(AsyncResult.isFailure(basket), "your basket") : !cart.lines.length ? h.view.style({ gap }).children(heading("Your basket is empty"), home)
				: h.view.style({ gap }).children(heading("Your basket"), cart.lines.map((l) => line(l, true)), totals(totalsOf(cart.lines, model.draft.delivery)),
					Button(h, { label: "Checkout", tone: "accent", disabled: busy || cart.lines.some((l) => l.quantity > l.left), onPress: go(ShopRoute.Checkout()) })),
			Checkout: () => !cart ? pending(AsyncResult.isFailure(basket), "your basket") : !cart.lines.length && model.pending !== "order" ? h.view.style({ gap }).children(heading("Your basket is empty"), home)
				: h.view.style({ gap }).children(heading("Checkout"), hint("Sample shop. No payment is taken."),
					Checkout(h, { draft: model.draft, validate: model.validate, busy, update: (field, value) => Msg.Field({ field, value }), country: (value) => Msg.Country({ value }), delivery: (value) => Msg.Delivery({ value }) }),
					totals(totalsOf(cart.lines, model.draft.delivery)),
					model.validate && !detailsOf(model.draft) && InlineNotice(h, { tone: "danger", text: "Check the highlighted fields before placing your order." }),
					Button(h, { label: "Place order", testID: "shop-order", busy: model.pending === "order", disabled: busy || !cart.lines.length, tone: "accent", onPress: Msg.Order() })),
			Order: ({ params }) => {
				if (!AsyncResult.isSuccess(order) || order.value.id !== params.id) return pending(AsyncResult.isFailure(order), "this order")
				const { details, lines, totals: sum } = order.value
				return h.view.style({ gap }).children(heading(`Order ${params.id}`), text("Thank you. No payment was taken."), text(details.name), text(details.email),
					text([details.line1, details.line2, details.city, details.postcode, details.country].filter(Boolean).join(", ")), hint(deliveryLabel[details.delivery]),
					lines.map((l) => line(l, false)), totals(sum), home)
			},
			NotFound: () => h.view.style({ gap }).children(heading("Page not found"), home),
		})
		return h.view.style({ flex: 1 }).children(
			h.view.style({ ...row, paddingHorizontal: gap, paddingVertical: t.space.sm, justifyContent: "space-between" }).children(
				model.stack.length > 1 ? Button(h, { label: "Back", emphasis: "ghost", onPress: Msg.Back() }) : route._tag === "Catalog" ? heading(shop.name) : home,
				Button(h, { testID: "shop-basket", label: cart ? `Basket (${countOf(cart)})` : "Basket", disabled: route._tag === "Basket" || model.pending === "order", onPress: go(ShopRoute.Basket()) })),
			model.refusal !== null && InlineNotice(h, { text: model.refusal, tone: "danger", action: Button(h, { label: "Dismiss", onPress: Msg.Dismiss() }) }),
			h.scroll.key(route._tag === "Product" ? route.params.id : route._tag).keyboardShouldPersistTaps("handled").style({ flex: 1 })
				.children(h.view.style({ padding: gap, alignSelf: "center", width: "100%", maxWidth: route._tag === "Catalog" ? 980 : 640 }).children(page)),
		)
	},
})

export const ShopNativeNoDeps = Native.component({ name: "ShopNative", props: Props, model: Schema.Null, message: Schema.Never }).make({
	init: () => null, update: {},
	view: (h) => ThemeProvider(h, { view: (t) => LayoutProvider(h, { view: () => SafeArea(h).style({ flex: 1, backgroundColor: t.color.panel }).children(
		KeyboardAvoidingView(h, { props: { behavior: "padding" }, view: (parts) => parts.root(h.view.style({ flex: 1 })).children(Store(h, { props: h.props })) }),
	) }) }),
})
const services = Layer.mergeAll(GetBasket.layer, GetProduct.layer, ListProducts.layer, GetOrder.layer, AddToBasket.layer, SetQuantity.layer, RemoveFromBasket.layer, PlaceOrder.layer)
export const ShopNative = ShopNativeNoDeps.pipe(Component.provide(services.pipe(Layer.provideMerge(ShopLive))))
