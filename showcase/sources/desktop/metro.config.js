// The GPUI CLI loads desktop/metro.config.js for both init-desktop and package-desktop.
const { resolve } = require("node:path")
module.exports = import("../metro.base.mjs").then(({ desktopMetro }) => desktopMetro(resolve(__dirname, "..")))
