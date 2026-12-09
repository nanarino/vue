<script setup lang="ts">
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    provide,
    reactive,
    ref,
    watch,
} from "vue"
import type { PanelState, SplitterContext } from "./context"
import { splitterKey } from "./context"
import {
    computeInitial,
    dragResize,
    fixToPrecision,
    resizePanel,
    resolveSize,
} from "./resize"
import type {
    Orientation,
    ResizeStrategy,
    Size,
    SplitterProps,
    SplitterSlot,
    SplitterSlotProps,
} from "./types"

const props = withDefaults(defineProps<SplitterProps>(), {
    orientation: "horizontal",
    initialSizes: () => [],
})

const sizes = defineModel<number[]>("sizes", { default: () => [] })

defineSlots<{
    default?: SplitterSlot
}>()

const rootEl = ref<HTMLElement | null>(null)
const rootSize = ref(0)
const dragging = ref(false)
const panels = reactive<PanelState[]>([])
const orientation = computed(() => props.orientation)
const direction = computed(() =>
    orientation.value === "vertical" ? "column" : "row",
)
let order: string[] = []
let mounted = false
let observer: ResizeObserver | null = null
let drag: { origin: number[]; preceding: number } | null = null
let previousCursor = ""
let previousUserSelect = ""

function contentMainSize(el: HTMLElement, orientation: Orientation) {
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    if (orientation === "horizontal") {
        return (
            rect.width -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight) -
            parseFloat(style.borderLeftWidth) -
            parseFloat(style.borderRightWidth)
        )
    }
    return (
        rect.height -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom) -
        parseFloat(style.borderTopWidth) -
        parseFloat(style.borderBottomWidth)
    )
}

function measure() {
    const el = rootEl.value
    if (!el) return
    rootSize.value = contentMainSize(el, props.orientation)
}

function syncOrder() {
    if (panels.some(panel => !panel.el)) return
    const current = panels.map(panel => panel.id)
    const sorted = panels.slice().sort((a, b) => {
        const position = a.el!.compareDocumentPosition(b.el!)
        if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1
        if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1
        return 0
    })
    const nextIds = sorted.map(panel => panel.id)
    if (current.every((id, index) => id === nextIds[index])) return
    const sizeOf = new Map(current.map((id, index) => [id, sizes.value[index]]))
    panels.splice(0, panels.length, ...sorted)
    if (sizes.value.length === current.length) {
        sizes.value = nextIds.map(id => sizeOf.get(id) ?? 0)
    }
    if (order.length) order = nextIds.slice()
}

function initialUsesPixels() {
    if (props.initialSizes.some(size => typeof size === "string")) return true
    return panels.some(panel => typeof panel.initialSize === "string")
}

function sameOrder(ids: string[]) {
    return (
        order.length === ids.length &&
        order.every((id, index) => id === ids[index]) &&
        sizes.value.length === ids.length
    )
}

function ensureLayout() {
    syncOrder()
    const ids = panels.map(panel => panel.id)
    if (!ids.length) {
        if (sizes.value.length) sizes.value = []
        order = []
        return
    }
    if (initialUsesPixels() && !rootSize.value) return
    if (sameOrder(ids)) return
    if (!order.length && sizes.value.length === ids.length) {
        order = ids.slice()
        return
    }
    if (!order.length) {
        sizes.value = computeInitial(
            panels,
            rootSize.value || 1,
            props.initialSizes,
        )
        order = ids.slice()
        return
    }

    const previous = new Map(
        order.map((id, index) => [id, sizes.value[index] ?? 0]),
    )
    const root = rootSize.value || 1
    const draft = panels.map(panel => {
        if (previous.has(panel.id)) return previous.get(panel.id)!
        if (panel.initialSize == null) return null
        return resolveSize(panel.initialSize, root)
    })
    const known = draft.reduce<number>((sum, size) => sum + (size ?? 0), 0)
    const missing = draft.filter(size => size == null).length
    const fill = missing ? (1 - known) / missing : 0
    const next = draft.map(size => fixToPrecision(size ?? fill))
    sizes.value = normalizeTotal(next)
    order = ids.slice()
}

function normalizeTotal(next: number[]) {
    const total = next.reduce((sum, size) => sum + size, 0)
    if (total > 0 && Math.abs(total - 1) > 1e-4) {
        const scaled = next.map(size => fixToPrecision(size / total))
        const head = scaled.slice(0, -1).reduce((sum, size) => sum + size, 0)
        scaled[scaled.length - 1] = fixToPrecision(1 - head)
        return scaled
    }
    return next
}

function register(panel: PanelState) {
    panels.push(panel)
    if (mounted) nextTick(ensureLayout)
}

function unregister(id: string) {
    const index = panels.findIndex(panel => panel.id === id)
    if (index < 0) return
    panels.splice(index, 1)
    order = order.filter(panelId => panelId !== id)
    if (!mounted) return
    const next = sizes.value.slice()
    next.splice(index, 1)
    if (!next.length) {
        sizes.value = []
        return
    }
    const total = next.reduce((sum, size) => sum + size, 0)
    sizes.value = total
        ? next.map(size => fixToPrecision(size / total))
        : computeInitial(panels, rootSize.value || 1, props.initialSizes)
    const head = sizes.value.slice(0, -1).reduce((sum, size) => sum + size, 0)
    if (sizes.value.length) {
        const balanced = sizes.value.slice()
        balanced[balanced.length - 1] = fixToPrecision(1 - head)
        sizes.value = balanced
    }
}

function resize(index: number, size: Size, strategy: ResizeStrategy = "both") {
    const panel = panels[index]
    const root = rootSize.value
    if (!panel || !root) return
    const minSize = resolveSize(panel.minSize, root)
    const maxSize = resolveSize(panel.maxSize, root)
    const next = Math.max(minSize, Math.min(resolveSize(size, root), maxSize))
    const delta = next - (sizes.value[index] ?? 0)
    sizes.value = resizePanel({
        delta,
        strategy,
        panelIndex: index,
        panels,
        sizes: sizes.value.slice(),
        collapsible: false,
        rootSize: root,
    })
}

function collapse(index: number, strategy: ResizeStrategy = "both") {
    const panel = panels[index]
    const root = rootSize.value
    if (!panel?.collapsible || !root) return
    const collapsedSize = resolveSize(panel.collapsedSize, root)
    const current = sizes.value[index] ?? 0
    if (fixToPrecision(current) === collapsedSize) return
    sizes.value = resizePanel({
        delta: collapsedSize - current,
        strategy,
        panelIndex: index,
        panels,
        sizes: sizes.value.slice(),
        collapsible: true,
        rootSize: root,
    })
}

function expand(index: number, strategy: ResizeStrategy = "both") {
    const panel = panels[index]
    const root = rootSize.value
    if (!panel?.collapsible || !root) return
    const collapsedSize = resolveSize(panel.collapsedSize, root)
    const current = sizes.value[index] ?? 0
    if (fixToPrecision(current) !== collapsedSize) return
    const minSize = resolveSize(panel.minSize, root)
    sizes.value = resizePanel({
        delta: minSize - current,
        strategy,
        panelIndex: index,
        panels,
        sizes: sizes.value.slice(),
        collapsible: true,
        rootSize: root,
    })
}

function precedingCount(handle: HTMLElement) {
    let count = 0
    for (const panel of panels) {
        if (!panel.el) continue
        const position = handle.compareDocumentPosition(panel.el)
        if (position & Node.DOCUMENT_POSITION_PRECEDING) count += 1
    }
    return count
}

function beginDrag(handle: HTMLElement) {
    syncOrder()
    measure()
    drag = {
        origin: sizes.value.slice(),
        preceding: precedingCount(handle),
    }
    if (dragging.value) return
    dragging.value = true
    previousCursor = document.body.style.cursor
    previousUserSelect = document.body.style.userSelect
    document.body.style.cursor =
        props.orientation === "horizontal" ? "col-resize" : "row-resize"
    document.body.style.userSelect = "none"
}

function updateDrag(deltaPx: number) {
    const root = rootSize.value
    if (!drag || !root) return
    const next = dragResize({
        delta: deltaPx / root,
        precedingCount: drag.preceding,
        panels,
        sizes: drag.origin,
        rootSize: root,
    })
    if (next.every((size, index) => size === sizes.value[index])) return
    sizes.value = next
}

function endDrag() {
    drag = null
    if (!dragging.value) return
    dragging.value = false
    document.body.style.cursor = previousCursor
    document.body.style.userSelect = previousUserSelect
}

const context: SplitterContext = {
    orientation,
    sizes,
    rootSize,
    panels,
    register,
    unregister,
    resize,
    collapse,
    expand,
    beginDrag,
    updateDrag,
    endDrag,
}
provide(splitterKey, context)

const slotProps = computed<SplitterSlotProps>(() => ({
    orientation: props.orientation,
    sizes: sizes.value,
    resize,
    collapse,
    expand,
}))

onMounted(() => {
    mounted = true
    measure()
    ensureLayout()
    const el = rootEl.value
    if (!el) return
    observer = new ResizeObserver(() => {
        measure()
        ensureLayout()
    })
    observer.observe(el)
})

watch(
    () => props.orientation,
    () => nextTick(measure),
)

onBeforeUnmount(() => {
    endDrag()
    observer?.disconnect()
})

defineExpose({ resize, collapse, expand })
</script>
<template>
    <div
        ref="rootEl"
        class="na-splitter"
        :data-orientation="orientation"
        :data-dragging="dragging ? '' : null"
    >
        <slot v-bind="slotProps" />
    </div>
</template>
<style scoped>
:where(.na-splitter) {
    display: flex;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    box-sizing: border-box;
    flex-direction: v-bind(direction);
}
</style>
