export function closeTopPopover() {
    let invisiblePopover = top!.document.getElementById("token-branded:popcat")
    if (!invisiblePopover) {
        invisiblePopover = top!.document.createElement("div")
        invisiblePopover.popover = "auto"
        invisiblePopover.id = "token-branded:popcat"
        invisiblePopover.style.opacity = "0"
        invisiblePopover.style.pointerEvents = "none"
        top!.document.documentElement.appendChild(invisiblePopover)
    }
    invisiblePopover.showPopover()
}
