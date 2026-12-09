import root from "./root.vue"
import panel from "./panel.vue"
import handle from "./handle.vue"

const Splitter = Object.assign(root, { root, panel, handle })

export { Splitter, panel as SplitterPanel, handle as SplitterHandle }
export default Splitter
export * from "./types"
