import { Pagination } from "../../../src/native/Pagination.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => Pagination(h, {
	page: s.get("page", 3), pageSize: s.get("size", 20), total: 154, noun: ["issue", "issues"], pageSizes: [10, 20, 50],
	onPage: s.set("page"), onPageSize: (size, page) => s.put({ size, page }),
}))
