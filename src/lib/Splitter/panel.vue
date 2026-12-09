<script setup lang="ts">
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    reactive,
    ref,
    useId,
    watch,
    watchEffect,
} from "vue"
import type {
    SplitterPanelProps,
    SplitterPanelSlot,
    SplitterPanelSlotProps,
} from "./types"
import { useSplitterContext } from "./context"
import type { PanelState } from "./context"
import { isCollapsed } from "./resize"
import type { ResizeStrategy, Size } from "./types"

const props = withDefaults(defineProps<SplitterPanelProps>(), {
    collapsible: false,
    collapsedSize: 0,
    collapseThreshold: 0.05,
})

const limits = computed(() => ({
    init: props.size?.init ?? null,
    min: props.size?.min ?? 0,
    max: props.size?.max ?? 1,
}))

const emit = defineEmits<{
    resize: [size: number]
    collapse: [size: number]
    expand: [size: number]
}>()

defineSlots<{
    default?: SplitterPanelSlot
}>()

const ctx = useSplitterContext("Splitter.panel")

const autoId = useId()
const id = props.id || autoId
const state: PanelState = reactive({
    id,
    el: null,
    initialSize: limits.value.init,
    minSize: limits.value.min,
    maxSize: limits.value.max,
    collapsible: props.collapsible,
    collapsedSize: props.collapsedSize,
    collapseThreshold: props.collapseThreshold,
})

watchEffect(() => {
    state.initialSize = limits.value.init
    state.minSize = limits.value.min
    state.maxSize = limits.value.max
    state.collapsible = props.collapsible
    state.collapsedSize = props.collapsedSize
    state.collapseThreshold = props.collapseThreshold
})

function setEl(el: unknown) {
    state.el = el instanceof HTMLElement ? el : null
}

ctx.register(state)
onBeforeUnmount(() => ctx.unregister(id))

function panelIndex() {
    return ctx.panels.findIndex(panel => panel.id === id)
}

const size = computed(() => {
    const index = panelIndex()
    const value = index >= 0 ? ctx.sizes.value[index] : undefined
    if (typeof value === "number" && Number.isFinite(value)) return value
    if (typeof limits.value.init === "number") return limits.value.init
    return 1 / Math.max(ctx.panels.length, 1)
})

const collapsed = computed(() =>
    isCollapsed(size.value, state, ctx.rootSize.value || 1),
)

function resize(next: Size, strategy: ResizeStrategy = "both") {
    const index = panelIndex()
    if (index < 0) return
    ctx.resize(index, next, strategy)
}

function collapse(strategy: ResizeStrategy = "both") {
    const index = panelIndex()
    if (index < 0) return
    ctx.collapse(index, strategy)
}

function expand(strategy: ResizeStrategy = "both") {
    const index = panelIndex()
    if (index < 0) return
    ctx.expand(index, strategy)
}

const ready = ref(false)
onMounted(() => {
    nextTick(() => {
        ready.value = true
    })
})

watch(size, (value, previous) => {
    if (!ready.value || previous == null) return
    emit("resize", value)
    if (!props.collapsible) return
    const root = ctx.rootSize.value || 1
    const now = isCollapsed(value, state, root)
    const was = isCollapsed(previous, state, root)
    if (now && !was) emit("collapse", value)
    if (!now && was) emit("expand", value)
})

const slotProps = computed<SplitterPanelSlotProps>(() => ({
    size: size.value,
    minSize: limits.value.min,
    maxSize: limits.value.max,
    collapsible: props.collapsible,
    collapsedSize: props.collapsedSize,
    collapseThreshold: props.collapseThreshold,
    collapsed: collapsed.value,
    resize,
    collapse,
    expand,
    id,
}))

defineExpose({ resize, collapse, expand, size, collapsed, id })
</script>
<template>
    <div
        :id="id"
        :ref="setEl"
        class="na-splitter-panel"
        :data-orientation="ctx.orientation.value"
        :data-collapsed="collapsed ? '' : null"
        :data-expanded="props.collapsible && !collapsed ? '' : null"
        :style="{ flexBasis: `${size * 100}%` }"
    >
        <slot v-bind="slotProps" />
    </div>
</template>
<style scoped>
:where(.na-splitter-panel) {
    display: flex;
    flex-direction: column;
    flex-grow: 0;
    flex-shrink: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    box-sizing: border-box;
}
</style>
