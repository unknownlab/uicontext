import type * as Native from "@effect/ui-native/Native"
import { slideWindow } from "../Carousel.core.ts"
import { labels } from "../locale/labels.ts"
import { carouselLabels } from "../locale/en/carousel.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(carouselLabels)
export interface CarouselOptions<M, A, R = never> {
	readonly key?: string | undefined
	readonly label: string
	readonly items: readonly A[]
	readonly itemKey: (item: A) => string
	readonly slide: (item: A, index: number) => Native.NoTextInput<M, R>
	readonly perView?: 1 | 2 | 3 | 4 | undefined
	readonly dots?: boolean | undefined
	readonly current: string | null
	readonly onSelect: (key: string) => M
}
export const slideDeck = (button: typeof Button) => <M, A, R = never>(h: Native.H<M>, options: CarouselOptions<M, A, R>) => {
	const theme = themeOf(h)
	const per = options.perView ?? 1
	const { visible, start, count, previous, next, pages } = slideWindow(options.items, options.itemKey, options.current, per)
	const dots = options.dots ?? per === 1
	return h.view.key(options.key ?? options.label).prop("role", "group").prop("accessibilityLabel", options.label).style({ gap: theme.space.sm }).children(
		h.view.style({ flexDirection: "row", gap: theme.space.sm }).children(visible.map((item, index) =>
			h.view.key(options.itemKey(item)).style({ flex: 1, minWidth: 0 }).children(options.slide(item, start + index)))),
		pages.length > 1 && h.view.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.xs }).children(
			button(h, { label: t(h, "carousel.previousSlide"), size: "sm", emphasis: "outline", disabled: previous === undefined,
				onPress: previous === undefined ? undefined : options.onSelect(previous) }),
			h.text.prop("role", "status").prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted })
				.children(t(h, "carousel.slideNOfCount", { n: start + 1, count })),
			button(h, { label: t(h, "carousel.nextSlide"), size: "sm", emphasis: "outline", disabled: next === undefined,
				onPress: next === undefined ? undefined : options.onSelect(next) })),
		dots && pages.length > 1 && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
			pages.map((key, index) => button(h, { label: start === index ? "●" : "○", accessibilityLabel: t(h, "carousel.slideN", { n: index + 1 }),
				emphasis: "ghost", size: "sm", onPress: options.onSelect(key) }, { selected: start === index }).key(key))))
}
export const Carousel = slideDeck(Button)
