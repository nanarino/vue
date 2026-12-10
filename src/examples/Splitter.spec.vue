<script setup lang="ts">
import { ref, useTemplateRef, computed } from "vue"
import { Button } from "@/lib/Button"
import Splitter from "@/lib/Splitter"
import type { Orientation, SplitterPanelExpose } from "@/lib/Splitter"

const orientation = ref<Orientation>("horizontal")
const transform = computed(
    () => `rotate(${orientation.value === "vertical" ? 90 : 0}deg)`,
)
const directionT = computed(() =>
    orientation.value === "horizontal" ? "column" : "row",
)
const formPanel = useTemplateRef<SplitterPanelExpose>("formPanel")
const collapsedHandle = ref(true)
const source = ref(["蘋果", "香蕉", "櫻桃", "葡萄", "芒果"])
const target = ref(["西瓜", "桃子"])
const pickedSource = ref<string[]>([])
const pickedTarget = ref<string[]>([])

function move(from: string[], picked: string[]) {
    const moving = from.filter(item => picked.includes(item))
    return {
        from: from.filter(item => !picked.includes(item)),
        moving,
    }
}
</script>
<template>
    <main style="display: contents">
        <header style="margin-bottom: 8px">
            <Button
                #prefix
                square
                :data-orientation="orientation"
                @click="
                    () => {
                        if (!formPanel) return
                        if (formPanel.collapsed) formPanel.expand()
                        else formPanel.collapse()
                    }
                "
            >
                <iconify-icon
                    :icon="`line-md:menu-${formPanel?.collapsed ? 'un' : ''}fold-left`"
                />
            </Button>
        </header>
        <div class="stage">
            <Splitter :orientation>
                <Splitter.panel
                    ref="formPanel"
                    :size="{ init: 0.5, min: 0.5, max: 0.8 }"
                    collapsible
                >
                    <form @submit.prevent>
                        <label class="na-form-item">
                            <span>orientation</span>
                            <div class="na-input-wrapper" style="width: 8em">
                                <select
                                    class="na-select"
                                    v-model="orientation"
                                    name="orientation"
                                >
                                    <button>
                                        <selectedcontent></selectedcontent>
                                        <iconify-icon
                                            icon="line-md:chevron-down"
                                        />
                                    </button>
                                    <option value="horizontal">
                                        horizontal
                                    </option>
                                    <option value="vertical">vertical</option>
                                </select>
                            </div>
                        </label>
                        <label class="na-form-item">
                            <span>collapsed handle</span>
                            <div class="na-input-wrapper">
                                <span class="na-switch">
                                    <input
                                        type="checkbox"
                                        class="na-input"
                                        v-model="collapsedHandle"
                                        name="collapsed-handle"
                                    />
                                    <i class="na-switch-mover"></i>
                                    <span class="na-switch-slot"></span>
                                </span>
                            </div>
                        </label>
                    </form>
                </Splitter.panel>
                <Splitter.handle
                    v-show="collapsedHandle || !formPanel?.collapsed"
                    label="調整第一塊面板"
                />
                <Splitter.panel :size="{ init: 0.25, min: 0.1 }">
                    <div class="list">
                        <p>待選</p>
                        <ul>
                            <li v-for="item of source" :key="item">
                                <label class="na-checkbox">
                                    <input
                                        class="na-input"
                                        v-model="pickedSource"
                                        type="checkbox"
                                        :value="item"
                                    />
                                    <span class="na-checkbox-label">
                                        {{ item }}
                                    </span>
                                </label>
                            </li>
                        </ul>
                    </div>
                </Splitter.panel>
                <Splitter.handle label="在待選和已選之間搬移">
                    <div class="shuttle" :data-orientation="orientation">
                        <Button
                            #prefix
                            size="sm"
                            round
                            :disabled="pickedSource.length === 0"
                            @click="
                                () => {
                                    const next = move(source, pickedSource)
                                    source = next.from
                                    target = [...target, ...next.moving]
                                    pickedSource = []
                                }
                            "
                        >
                            <iconify-icon icon="line-md:arrow-right-circle" />
                        </Button>
                        <Button
                            #prefix
                            size="sm"
                            round
                            :disabled="pickedTarget.length === 0"
                            @click="
                                () => {
                                    const next = move(target, pickedTarget)
                                    target = next.from
                                    source = [...source, ...next.moving]
                                    pickedTarget = []
                                }
                            "
                        >
                            <iconify-icon icon="line-md:arrow-left-circle" />
                        </Button>
                    </div>
                </Splitter.handle>
                <Splitter.panel :size="{ init: 0.25, min: 0.1 }">
                    <div class="list">
                        <p>已選</p>
                        <ul>
                            <li v-for="item of target" :key="item">
                                <label class="na-checkbox">
                                    <input
                                        class="na-input"
                                        v-model="pickedTarget"
                                        type="checkbox"
                                        :value="item"
                                    />
                                    <span class="na-checkbox-label">
                                        {{ item }}
                                    </span>
                                </label>
                            </li>
                        </ul>
                    </div>
                </Splitter.panel>
            </Splitter>
        </div>
    </main>
</template>
<style scoped>
:deep(.na-button):has(iconify-icon) {
    transition: transform 0.2s ease-in-out;
    transform: v-bind(transform);
    font-size: 24px;
}
.stage {
    display: flex;
    box-sizing: border-box;
    height: 80vh;
    padding: 8px;
    border-radius: 12px;
    background: oklch(var(--gray-3));
    --color-switch--checked: var(--primary-7);
}
form,
.list {
    box-sizing: border-box;
    flex: 1;
    padding: 12px;
    overflow: auto;
}
.list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    border-radius: 8px;
    background: oklch(var(--gray-2));
    p {
        margin: 0;
        line-height: 22px;
    }
    ul {
        margin: 0;
        padding: 0;
        list-style: none;
        display: grid;
        gap: 6px;
        label {
            --indent-checkbox: 1.5em;
            cursor: pointer;
        }
    }
}
.shuttle {
    position: absolute;
    z-index: 1;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    gap: 1em;
    flex-direction: v-bind(directionT);
}
</style>
