import { defineConfig } from "astro/config"
import vue from "@astrojs/vue"

// https://astro.build/config
export default defineConfig({
    integrations: [
        vue({
            template: {
                compilerOptions: {
                    // <selectedcontent> 尚未被 Vue 視為原生標籤，暫列為自訂元素，否則 hydration 會不一致。Vue 內建認識後移除此判斷。
                    isCustomElement: tag =>
                        tag === "iconify-icon" || tag === "selectedcontent",
                },
            },
        }),
    ],
})
