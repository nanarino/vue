<script setup lang="ts">
import { shallowRef, useTemplateRef, ref, h, onMounted } from "vue"
import { ImageUploader, type Image } from "@/lib/ImageUploader"
import { message } from "@/scripts/client/message"

const imgs = shallowRef<Image[]>([])
const ImageUploaderRef = useTemplateRef("ImageUploaderRef")

// 自訂圖示
const renderAppendIcon = () => h("iconify-icon", { icon: "line-md:plus" })
const renderRemoveIcon = () => h("iconify-icon", { icon: "line-md:remove" })

const change = async (item: {
    images: Image[]
    action: "append" | "remove"
}) => {
    console.log(item)
    console.log(ImageUploaderRef.value?.size)
}

// 初始相片。只在瀏覽器裡取，服務端 fetch 無法解析站內路徑
onMounted(async () => {
    try {
        const res = await fetch(
            `${import.meta.env.BASE_URL}images/IMG_2568.json`,
        )
        if (!res.ok) return
        const IMG_2568 = (await res.json()) as Image
        if (IMG_2568.url)
            IMG_2568.url = IMG_2568.url.replace(/^\//, import.meta.env.BASE_URL)
        imgs.value = [IMG_2568]
    } catch (error) {
        console.error(error)
    }
})

// 測試 `v-if`
const hidden = ref(false)
</script>
<template>
    <main style="display: contents">
        <ImageUploader
            class="uploader"
            v-if="!hidden"
            v-model="imgs"
            :limit="9"
            :accept="[`image/gif`, `image/jpeg`, `image/png`]"
            ref="ImageUploaderRef"
            @change="change"
            :render-append-icon
            :render-remove-icon
            @over-limit="message({ content: `最多9張`, primary: `danger` })"
        />
        <p class="na-paragraph na-font-mono" data-has-indent>
            {{ imgs.map((x: Image) => x.name) }}
        </p>
        <form onsubmit="return false">
            <label class="na-form-item">
                <span>hidden</span>
                <div class="na-input-wrapper">
                    <span class="na-switch">
                        <input
                            type="checkbox"
                            class="na-input"
                            v-model="hidden"
                            id="hidden"
                            name="hidden"
                        />
                        <i class="na-switch-mover"></i>
                        <span class="na-switch-slot"></span>
                    </span>
                </div>
            </label>
        </form>
    </main>
</template>
<style>
@media screen and (min-width: 1024px) {
    :root {
        --max-width-code-aside: 660px;
    }
}
</style>
<style scoped>
.uploader {
    @media screen and (max-width: 1650px) and (min-width: 1024px) {
        /** 代碼塊在右側 且熒幕較小時 */
        grid-template-columns: repeat(3, 1fr);
    }

    @media screen and (min-width: 1024px) {
        /** 代碼塊在右側時 需要減去代碼塊寬度 */
        max-width: calc(100vw - var(--max-width-code-aside, 540px));
    }
}
form {
    margin: 2em;
}
</style>
