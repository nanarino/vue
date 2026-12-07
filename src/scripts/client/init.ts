// CSS Houdini
import smoothCorners from "smooth-corners?url"
// 需要引入一下 window上有宣告theme
import type { Theme as _Theme } from "@holy-two/data-theme"
import message from "./message"

declare global {
    namespace CSS {
        const paintWorklet: Worklet
    }
}

// 整頁 View Transition 會先截舊頁面。首頁 WebGL 和混合模式會讓這次截圖把前進、後退都卡住。
function instantSwap(
    callback?: ViewTransitionUpdateCallback | StartViewTransitionOptions,
) {
    const run =
        typeof callback === "function" ? callback : callback?.update
    const updateCallbackDone = Promise.resolve().then(() => run?.())
    const finished = updateCallbackDone.then(
        () => undefined,
        () => undefined,
    )
    return {
        updateCallbackDone,
        ready: finished,
        finished,
        skipTransition() {},
        types: new Set<string>(),
    } as ViewTransition
}

if (
    typeof document.startViewTransition === "function" &&
    document.startViewTransition !== instantSwap
) {
    document.startViewTransition = instantSwap
}

const navMask = () => document.getElementById("nav-mask")
document.addEventListener("astro:before-preparation", () => {
    navMask()?.removeAttribute("hidden")
    document.documentElement.style.overflow = "hidden"
})
document.addEventListener("astro:page-load", () => {
    navMask()?.setAttribute("hidden", "")
    document.documentElement.style.overflow = ""
})

if (CSS && "paintWorklet" in CSS) {
    CSS.paintWorklet.addModule(smoothCorners)
}

document.addEventListener("astro:after-swap", () => {
    document.documentElement.dataset["theme"] = window.theme
    message.reset()
})
