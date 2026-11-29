import type { Component, VNode } from "vue"

export interface ButtonGroupProps {
    /**
     * 行內最多直接顯示的按鈕數，「更多」也佔一個。
     * 超過時，「更多」佔其中一個位置，其餘多出來的按鈕放進「更多」。
     * 若「更多」裡只會剩下一個按鈕，則改為直接顯示，不出現「更多」。
     * 未傳時全部直接顯示。
     */
    max?: number
}

/** `<component :is="render" :nodes="overflow" />` */
export interface ButtonGroupRenderProps {
    nodes?: VNode[]
}

export interface ButtonGroupDropdownSlotProps {
    open?: boolean
    setOpen: (value?: boolean) => void
    popoverEl?: unknown
    setPopoverEl: (el?: unknown) => void
    /** 收進「更多」的按鈕數量 */
    count: number
    /** 超過 max 的按鈕 */
    overflow: VNode[]
    /**
     * 把溢出的按鈕畫進 Dropdown。
     * `<component :is="render" :nodes="overflow" />`
     */
    render: Component<ButtonGroupRenderProps>
}
