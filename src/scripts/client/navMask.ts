import leafUrl from "@/components/NavMask/leaf.png?url"
import fragmentSource from "@/components/NavMask/fragment.glsl?raw"
import vertexSource from "@/components/NavMask/quad.vert?raw"

// 播放速度固定為著色器的 1 倍速，不跟著載入時間變。燒盡是 t = π / 0.65。
// 播完停在最後一幀，不循環。頁面先就緒就等播完再收；載入更久就維持遮罩。
// 進度只跟著畫出來的幀走。主線程卡住時不把這段時間算進去，避免一畫出來就燒完。
const DISSOLVE_S = Math.PI / 0.65
const DISSOLVE_MS = DISSOLVE_S * 1000
const MAX_STEP_MS = 34

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source.replace(/^\uFEFF/, "").trimStart())
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader) || "shader")
        gl.deleteShader(shader)
        return null
    }
    return shader
}

// 銀杏葉 PNG 提供輪廓和顏色。畫進正方形時保持長寬比，避免被拉扁。
function loadLeaf(
    gl: WebGL2RenderingContext,
    program: WebGLProgram,
    texture: WebGLTexture | null,
    fit: WebGLUniformLocation | null,
) {
    const image = new Image()
    image.onload = () => {
        const width = image.naturalWidth
        const height = image.naturalHeight
        const scan = document.createElement("canvas")
        scan.width = width
        scan.height = height
        const scanContext = scan.getContext("2d", { willReadFrequently: true })
        if (!scanContext || !texture) return
        scanContext.drawImage(image, 0, 0)
        const pixels = scanContext.getImageData(0, 0, width, height).data
        let minX = width
        let minY = height
        let maxX = 0
        let maxY = 0
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (pixels[(y * width + x) * 4 + 3] < 16) continue
                if (x < minX) minX = x
                if (y < minY) minY = y
                if (x > maxX) maxX = x
                if (y > maxY) maxY = y
            }
        }
        const cropW = Math.max(1, maxX - minX + 1)
        const cropH = Math.max(1, maxY - minY + 1)
        const side = 1024
        const scale = (side * 0.9) / Math.max(cropW, cropH)
        const destW = cropW * scale
        const destH = cropH * scale
        const square = document.createElement("canvas")
        square.width = side
        square.height = side
        const ctx = square.getContext("2d")
        if (!ctx) return
        ctx.drawImage(
            scan,
            minX,
            minY,
            cropW,
            cropH,
            (side - destW) / 2,
            (side - destH) / 2,
            destW,
            destH,
        )
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            square,
        )
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.useProgram(program)
        if (fit) gl.uniform4f(fit, 0, 0, 1, 1)
    }
    image.src = leafUrl
}

function mountShader(mask: HTMLElement) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null
    const host = mask.querySelector(".nav-mask-loading")
    if (!(host instanceof HTMLElement)) return null
    const canvas = document.createElement("canvas")
    host.append(canvas)
    const gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
    })
    if (!gl) return null
    const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
    if (!vertex || !fragment) return null
    const program = gl.createProgram()
    if (!program) return null
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(program) || "link")
        return null
    }
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
    )
    const position = gl.getAttribLocation(program, "a_position")
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    const resolution = gl.getUniformLocation(program, "u_resolution")
    const time = gl.getUniformLocation(program, "u_time")
    const fit = gl.getUniformLocation(program, "u_fit")
    const clover = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, clover)
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 0]),
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(gl.getUniformLocation(program, "u_clover"), 0)
    gl.uniform4f(fit, 0, 0, 1, 1)
    loadLeaf(gl, program, clover, fit)

    return (elapsed: number) => {
        const dpr = Math.min(devicePixelRatio || 1, 2)
        const width = Math.max(1, Math.round(host.clientWidth * dpr))
        const height = Math.max(1, Math.round(host.clientHeight * dpr))
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width
            canvas.height = height
        }
        gl.viewport(0, 0, canvas.width, canvas.height)
        gl.uniform2f(resolution, canvas.width, canvas.height)
        gl.uniform1f(time, Math.min(elapsed, DISSOLVE_S))
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, clover)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
}

export function bindNavMask(mask: HTMLElement) {
    const draw = mountShader(mask)
    let navId = 0
    let readyId = 0
    let played = 0
    let last = 0
    let frame = 0
    let holding = false

    const hide = () => {
        cancelAnimationFrame(frame)
        frame = 0
        mask.setAttribute("hidden", "")
        document.documentElement.style.overflow = ""
    }
    const step = (now: number) => {
        frame = 0
        if (!draw || navId === 0) return
        const stepMs =
            last === 0 ? 0 : Math.min(Math.max(0, now - last), MAX_STEP_MS)
        last = now
        played = Math.min(played + stepMs, DISSOLVE_MS)
        draw(played / 1000)
        if (played < DISSOLVE_MS) {
            frame = requestAnimationFrame(step)
            return
        }
        holding = true
        if (readyId === navId) hide()
    }

    return {
        show() {
            navId += 1
            readyId = 0
            holding = false
            played = 0
            last = 0
            mask.removeAttribute("hidden")
            document.documentElement.style.overflow = "hidden"
            cancelAnimationFrame(frame)
            frame = draw ? requestAnimationFrame(step) : 0
        },
        ready() {
            if (navId === 0) return
            readyId = navId
            if (holding || !draw) hide()
        },
    }
}
