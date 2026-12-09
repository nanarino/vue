<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue"
import type { SplitterHandleProps } from "./types"
import { useSplitterContext } from "./context"
import { fixToPrecision, resolveSize } from "./resize"

const props = withDefaults(defineProps<SplitterHandleProps>(), {
    label: "調整面板大小",
})

defineSlots<{
    default?: () => unknown
}>()

const ctx = useSplitterContext("Splitter.handle")

const el = ref<HTMLElement | null>(null)
const dragging = ref(false)
let stopDrag: (() => void) | null = null

const aria = computed(() => {
    const handle = el.value
    const preceding = []
    const following = []
    for (const panel of ctx.panels) {
        if (!handle || !panel.el) {
            following.push(panel)
            continue
        }
        const position = handle.compareDocumentPosition(panel.el)
        if (position & Node.DOCUMENT_POSITION_PRECEDING) preceding.push(panel)
        else following.push(panel)
    }
    const root = ctx.rootSize.value || 1
    const indexes = new Map(ctx.panels.map((panel, index) => [panel, index]))
    const now = preceding.reduce((sum, panel) => {
        const index = indexes.get(panel) ?? -1
        return sum + (ctx.sizes.value[index] ?? 0)
    }, 0)
    const min = preceding.reduce(
        (sum, panel) => sum + resolveSize(panel.minSize, root),
        0,
    )
    const max =
        1 -
        following.reduce(
            (sum, panel) => sum + resolveSize(panel.minSize, root),
            0,
        )
    return {
        controls: preceding.at(-1)?.id,
        now: fixToPrecision(now),
        min: fixToPrecision(min),
        max: fixToPrecision(Math.max(min, max)),
    }
})

function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    const handle = event.currentTarget
    if (!(handle instanceof HTMLElement)) return
    const target = event.target
    if (
        target instanceof Element &&
        target !== handle &&
        target.closest("button, a, input, textarea, select, label")
    ) {
        return
    }
    event.preventDefault()
    const axis = ctx.orientation.value === "horizontal" ? "clientX" : "clientY"
    const start = event[axis]
    dragging.value = true
    ctx.beginDrag(handle)

    const onMove = (ev: PointerEvent) => {
        ctx.updateDrag(ev[axis] - start)
    }
    const onUp = (ev: PointerEvent) => {
        if (handle.hasPointerCapture(ev.pointerId)) {
            handle.releasePointerCapture(ev.pointerId)
        }
        stop()
        dragging.value = false
        ctx.endDrag()
    }
    const stop = () => {
        handle.removeEventListener("pointermove", onMove)
        handle.removeEventListener("pointerup", onUp)
        handle.removeEventListener("pointercancel", onUp)
        stopDrag = null
    }
    stopDrag = stop
    handle.addEventListener("pointermove", onMove)
    handle.addEventListener("pointerup", onUp)
    handle.addEventListener("pointercancel", onUp)
    try {
        handle.setPointerCapture(event.pointerId)
    } catch {
        // pointer id 不在追蹤中時，仍靠元素上的監聽結束拖拽
    }
}

onBeforeUnmount(() => {
    stopDrag?.()
    if (dragging.value) ctx.endDrag()
})
</script>
<template>
    <div
        ref="el"
        class="na-splitter-handle"
        role="separator"
        tabindex="0"
        :aria-label="props.label"
        :aria-controls="aria.controls"
        :aria-orientation="ctx.orientation.value"
        :aria-valuemin="aria.min"
        :aria-valuemax="aria.max"
        :aria-valuenow="aria.now"
        :data-orientation="ctx.orientation.value"
        :data-dragging="dragging ? '' : null"
        @pointerdown="onPointerDown"
    >
        <slot />
    </div>
</template>
<style scoped>
.na-splitter-handle {
    position: relative;
    flex: 0 0 auto;
    align-self: stretch;
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    z-index: 1;
    background: transparent;
    color: inherit;
    font: inherit;
    appearance: none;
    touch-action: none;
    user-select: none;
}
.na-splitter-handle[data-orientation="horizontal"] {
    width: 10px;
    min-width: 10px;
    cursor: col-resize;
}
.na-splitter-handle[data-orientation="vertical"] {
    height: 10px;
    min-height: 10px;
    cursor: row-resize;
}
.na-splitter-handle::after {
    content: "";
    position: absolute;
    background: oklch(var(--gray-5));
    border-radius: 1px;
}
.na-splitter-handle[data-orientation="horizontal"]::after {
    top: 0;
    bottom: 0;
    left: 50%;
    width: 2px;
    transform: translateX(-50%);
}
.na-splitter-handle[data-orientation="vertical"]::after {
    left: 0;
    right: 0;
    top: 50%;
    height: 2px;
    transform: translateY(-50%);
}
.na-splitter-handle:hover::after,
.na-splitter-handle[data-dragging]::after {
    background: oklch(var(--pinkpurple-5));
}
.na-splitter-handle:focus-visible {
    outline: 1px solid oklch(var(--pinkpurple-5));
    outline-offset: -1px;
}
</style>
