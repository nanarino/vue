<script setup lang="ts">
import {
    Comment,
    Fragment,
    Text,
    markRaw,
    ref,
    shallowRef,
    type VNode,
} from "vue"
import type {
    ButtonGroupDropdownSlotProps,
    ButtonGroupProps,
    ButtonGroupRenderProps,
} from "."

const props = withDefaults(defineProps<ButtonGroupProps>(), {
    max: Infinity,
})

const slots = defineSlots<{
    default?: () => VNode[]
    dropdown: (props: ButtonGroupDropdownSlotProps) => VNode[]
}>()

const open = ref<boolean>()
const setOpen = (value?: boolean) => (open.value = value)
const popoverEl = shallowRef<unknown>()
const setPopoverEl = (el?: unknown) => (popoverEl.value = el)

const render = (slotProps: ButtonGroupRenderProps) => slotProps.nodes ?? []

function limitOf(max: number) {
    if (!Number.isFinite(max) || max < 0) return Infinity
    return Math.floor(max)
}

function flatten(nodes: VNode[]): VNode[] {
    const result: VNode[] = []
    for (const node of nodes) {
        if (node.type === Comment) continue
        if (
            node.type === Text &&
            (node.children == null || !String(node.children).trim())
        ) {
            continue
        }
        if (node.type === Fragment && Array.isArray(node.children)) {
            result.push(...flatten(node.children as VNode[]))
            continue
        }
        result.push(node)
    }
    return result
}

function rawNodes(nodes: VNode[]) {
    return markRaw(nodes)
}

const emit = defineEmits<{
    (e: "noMore"): void
}>()

function split() {
    const nodes = flatten(slots.default?.() ?? [])
    const limit = limitOf(props.max)
    // 「更多」佔 max 的一個位置，所以行內操作只留 limit - 1 個
    const inline = nodes.length > limit ? Math.max(limit - 1, 0) : nodes.length
    let visibleNodes = nodes.slice(0, inline)
    let overflowNodes = nodes.slice(inline)
    // 氣泡裡只會剩下一個按鈕時，改為直接顯示
    if (overflowNodes.length === 1) {
        visibleNodes = nodes.slice()
        overflowNodes = []
    }
    const visible = rawNodes(visibleNodes)
    const overflow = rawNodes(overflowNodes)
    if (overflow.length === 0) emit("noMore")
    return {
        visible,
        overflow,
        count: overflow.length,
    }
}
</script>
<template>
    <div>
        <template v-for="layout in [split()]" :key="0">
            <component :is="render" :nodes="layout.visible" />
            <slot
                v-if="layout.count"
                name="dropdown"
                v-bind="{
                    open,
                    setOpen,
                    count: layout.count,
                    overflow: layout.overflow,
                    render,
                    popoverEl,
                    setPopoverEl,
                }"
            />
        </template>
    </div>
</template>
