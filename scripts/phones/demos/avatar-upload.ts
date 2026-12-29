import { AvatarUpload } from "../../../src/native/AvatarUpload.ts"
import { screen } from "../demo.ts"

const photo = { src: "/p0.jpg", width: 1200, height: 800, area: null }
export default screen((h, s) => {
	const state = s.get("profile", { src: null, editing: null })
	return AvatarUpload(h, { label: "Profile picture", name: "Alex Lee", ...state, onChoose: s.to("profile", { ...state, editing: photo }),
		onEdit: (editing) => s.to("profile", { ...state, editing }), onRemove: s.to("profile", { src: null, editing: null }),
		onSave: ({ src }) => s.to("profile", { src, editing: null }) })
})
