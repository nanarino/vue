export function closeTopPopover() {
    const root = globalThis.top
    if (!root) return
    let invisiblePopover = root.document.getElementById("token-branded:popcat")
    if (!invisiblePopover) {
        invisiblePopover = root.document.createElement("div")
        invisiblePopover.popover = "auto"
        invisiblePopover.id = "token-branded:popcat"
        invisiblePopover.style.opacity = "0"
        invisiblePopover.style.pointerEvents = "none"
        root.document.documentElement.appendChild(invisiblePopover)
    }
    invisiblePopover.showPopover()
}
