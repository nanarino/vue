import { sleep } from "@/scripts/common"

export class Launcher {
    private queue?: HTMLDivElement
    constructor(parentElement?: HTMLElement) {
        if (typeof document !== "undefined" && document.body)
            this.reset(parentElement)
    }
    reset(parentElement: HTMLElement = document.body) {
        if (typeof document === "undefined" || !parentElement) return
        this.queue?.remove()
        this.queue = document.createElement("div")
        this.queue.className = `na-message-queue`
        parentElement.append(this.queue)
    }
    async emit(
        detail:
            | string
            | {
                  /**
                   * 內容 相當於直接傳string
                   */
                  content?: string
                  /**
                   * 主題 `"success" | "danger" | "warning" | "primary"` 其他非空值等效於傳primary
                   */
                  primary?: any
                  /**
                   * 持續時間
                   */
                  duration?: number
                  /**
                   * 額外的樣式 需要設置primary後才生效
                   */
                  style?: Record<string, string>
              },
    ) {
        const msg = document.createElement("div")
        let duration: number = 2000
        let primary: string = ""
        let style: Record<string, string> = {}
        let content = detail ?? "☘"
        if (typeof content != "string") {
            duration = content.duration ?? 2000
            primary = `${content.primary ?? ""}`
            style = content.style ?? {}
            content = `${content.content ?? "☘"}`
        }
        if (!this.queue) this.reset()
        if (!this.queue) return
        msg.innerHTML = `
            <div class="na-message">
                <p class="na-paragraph">${content}</p>
            </div>
        `
        if (primary) {
            const p = msg.firstElementChild as HTMLDivElement
            p.dataset.primary = primary
            Object.entries(style).map(x => p.style.setProperty(...x))
        }
        this.queue.appendChild(msg)
        msg.style.height = `${msg.offsetHeight}px`
        msg.style.transition = "opacity 1s, height 2s"
        await sleep(duration)
        msg.style.opacity = "0"
        msg.style.height = "0"
        await sleep(2000) // 2000對應 transition height 2s
        this.queue.removeChild(msg)
    }
}

const _ = new Launcher()

export default _

export const message = (...args: Parameters<typeof _.emit>) => _.emit(...args)
