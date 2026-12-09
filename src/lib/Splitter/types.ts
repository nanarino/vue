import type { VNode } from "vue"

/** 佔根容器主軸的比例（0 到 1），或像素（如 "240px"） */
export type Size = number | `${number}px`

export type Orientation = "horizontal" | "vertical"

/** 尺寸變化由哪一側的面板吸收 */
export type ResizeStrategy = "preceding" | "following" | "both"

export interface SplitterProps {
    /** @default "horizontal" */
    orientation?: Orientation
    /**
     * 各面板初始尺寸，按面板順序。
     * 面板自己的 size.init 優先。受控尺寸用 v-model:sizes。
     */
    initialSizes?: Size[]
}

export interface PanelSize {
    /** 初始尺寸 */
    init?: Size
    /** @default 0 */
    min?: Size
    /** @default 1 */
    max?: Size
}

export interface SplitterPanelProps {
    id?: string
    size?: PanelSize
    /** @default false */
    collapsible?: boolean
    /** 摺疊後的尺寸 @default 0 */
    collapsedSize?: Size
    /**
     * 撞到 minSize 之後，還要再拖多少才摺疊。
     * @default 0.05
     */
    collapseThreshold?: Size
}

export interface SplitterHandleProps {
    /** 分隔條的無障礙名稱 @default "調整面板大小" */
    label?: string
}

export interface SplitterSlotProps {
    orientation: Orientation
    sizes: number[]
    resize: (index: number, size: Size, strategy?: ResizeStrategy) => void
    collapse: (index: number, strategy?: ResizeStrategy) => void
    expand: (index: number, strategy?: ResizeStrategy) => void
}

/** 父元件透過 template ref 拿到的面板實例。size、collapsed 已自動解包。 */
export interface SplitterPanelExpose {
    size: number
    collapsed: boolean
    id: string
    resize: (size: Size, strategy?: ResizeStrategy) => void
    collapse: (strategy?: ResizeStrategy) => void
    expand: (strategy?: ResizeStrategy) => void
}

export interface SplitterPanelSlotProps {
    size: number
    minSize: Size
    maxSize: Size
    collapsible: boolean
    collapsedSize: Size
    collapseThreshold: Size
    collapsed: boolean
    resize: (size: Size, strategy?: ResizeStrategy) => void
    collapse: (strategy?: ResizeStrategy) => void
    expand: (strategy?: ResizeStrategy) => void
    id: string
}

export type SplitterSlot = (props: SplitterSlotProps) => VNode[]
export type SplitterPanelSlot = (props: SplitterPanelSlotProps) => VNode[]
