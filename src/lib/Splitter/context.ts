import { inject, type ComputedRef, type InjectionKey, type Ref } from "vue"
import type { PanelConstraints } from "./resize"
import type { Orientation, ResizeStrategy, Size } from "./types"

export type PanelState = PanelConstraints & {
    id: string
    el: HTMLElement | null
    initialSize: Size | null
}

export type SplitterContext = {
    orientation: ComputedRef<Orientation>
    sizes: Ref<number[]>
    rootSize: Ref<number>
    panels: PanelState[]
    register: (panel: PanelState) => void
    unregister: (id: string) => void
    resize: (index: number, size: Size, strategy?: ResizeStrategy) => void
    collapse: (index: number, strategy?: ResizeStrategy) => void
    expand: (index: number, strategy?: ResizeStrategy) => void
    beginDrag: (handle: HTMLElement) => void
    updateDrag: (deltaPx: number) => void
    endDrag: () => void
}

export const splitterKey: InjectionKey<SplitterContext> = Symbol("splitter")

export function useSplitterContext(owner: string) {
    const ctx = inject(splitterKey)
    if (!ctx) throw new Error(`${owner} must be used inside <Splitter>.`)
    return ctx
}
