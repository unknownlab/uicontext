import { Rating, RatingDisplay } from "../../../src/native/Rating.ts"
import { screen } from "../demo.ts"

export default screen(
	(h) => RatingDisplay(h, { value: 4.5, count: 142, size: "lg" }),
	(h, s) => Rating(h, { label: "Your rating", showLabel: true, words: ["Poor", "Fair", "Good", "Great", "Excellent"], clearable: true, value: s.get<number | null>("score", 4), onChange: s.set("score") }),
)
