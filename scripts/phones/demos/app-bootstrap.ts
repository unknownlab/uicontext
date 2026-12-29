import { AsyncResult } from "effect/reactivity"
import { AppBootstrap } from "../../../src/native/AppBootstrap.ts"
import { Button } from "../../../src/native/Button.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => AppBootstrap(h, {
	session: AsyncResult.success({ member: s.get("active", false) ? { id: "local" } : null }), requested: "Projects", home: "Home", allowed: () => true,
	onRetry: s.to("active", false), signIn: (page) => Button(h, { label: `Continue to ${page}`, onPress: s.to("active", true) }),
	signedIn: (_, page) => Button(h, { label: `${page} · Sign out`, onPress: s.to("active", false) }),
}))
