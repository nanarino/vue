<script setup lang="ts">
import { ref } from "vue"
import { ButtonGroup } from "@/lib/ButtonGroup"
import { Button } from "@/lib/Button"
import { message } from "@/scripts/client/message"
import { closeTopPopover } from "@/scripts/client/DOM"

const max = ref(2)
const rows = [
    { name: "週末草稿", status: "草稿" },
    { name: "活動方案", status: "審核中" },
    { name: "發行說明", status: "已發佈" },
] as const

function actionsOf(row: (typeof rows)[number]): {
    label: string
    primary?: true | "success" | "danger" | "warning"
    run: () => void
}[] {
    const done = (label: string) => () => {
        message({ content: `${row.name}：${label}`, primary: "primary" })
        closeTopPopover()
    }
    switch (row.status) {
        case "草稿":
            return [
                { label: "編輯", run: done("編輯") },
                { label: "刪除", primary: "danger", run: done("刪除") },
            ]
        case "審核中":
            return [
                { label: "查看", run: done("查看") },
                { label: "通過", primary: "success", run: done("通過") },
                { label: "駁回", primary: "danger", run: done("駁回") },
            ]
        case "已發佈":
            return [
                { label: "查看", run: done("查看") },
                { label: "下架", primary: "warning", run: done("下架") },
                { label: "複製", run: done("複製") },
                { label: "日誌", primary: true, run: done("日誌") },
                { label: "刪除", primary: "danger", run: done("刪除") },
            ]
    }
}
</script>
<template>
    <main style="display: contents">
        <section class="na-table-wrapper">
            <table class="na-table" style="min-width: 30em">
                <thead>
                    <tr>
                        <th>名稱</th>
                        <th>狀態</th>
                        <th>操作</th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row of rows" :key="row.name">
                        <td>{{ row.name }}</td>
                        <td>{{ row.status }}</td>
                        <td>
                            <ButtonGroup
                                :max
                                class="button-group"
                                @no-more="closeTopPopover"
                            >
                                <Button
                                    v-for="action in actionsOf(row)"
                                    :key="action.label"
                                    size="sm"
                                    :primary="action.primary"
                                    @click="action.run"
                                >
                                    {{ action.label }}
                                </Button>
                                <!-- 根據需要維護 open 或 popoverEl 來控製 popover 顯示 -->
                                <template
                                    #dropdown="{
                                        overflow,
                                        render,
                                        popoverEl,
                                        setPopoverEl,
                                    }"
                                >
                                    <div
                                        class="na-popover-wrapper"
                                        :style="`anchor-name: --popover-wrapper-${row.name}`"
                                    >
                                        <Button
                                            size="sm"
                                            @click="
                                                (
                                                    popoverEl as HTMLDialogElement
                                                )?.showPopover()
                                            "
                                        >
                                            更多
                                        </Button>
                                        <dialog
                                            class="na-popover sm"
                                            popover
                                            :style="`position-anchor: --popover-wrapper-${row.name}`"
                                            :ref="
                                                el => {
                                                    setPopoverEl(
                                                        el as HTMLDialogElement,
                                                    )
                                                }
                                            "
                                        >
                                            <form method="dialog">
                                                <component
                                                    :is="render"
                                                    :nodes="overflow"
                                                />
                                            </form>
                                        </dialog>
                                    </div>
                                </template>
                            </ButtonGroup>
                        </td>
                    </tr>
                </tbody>
            </table>
        </section>
        <form class="settings" @submit.prevent>
            <label class="na-form-item">
                <span>max</span>
                <div class="na-input-wrapper" style="width: 5em">
                    <input
                        class="na-input"
                        type="number"
                        min="1"
                        max="6"
                        v-model.number="max"
                    />
                </div>
            </label>
        </form>
    </main>
</template>
<style scoped>
.button-group {
    display: inline-flex;
    gap: 4px;
}
.na-popover {
    left: anchor(center);
    top: calc(anchor(bottom) + 4px);
    transform: translateX(-50%);
}
form.settings {
    margin: 2em;
    selectedcontent + iconify-icon {
        font-size: 16px;
        color: oklch(var(--gray-6));
    }
}
</style>
