import type { ResizeStrategy, Size } from "./types"

export type PanelConstraints = {
    minSize: Size
    maxSize: Size
    collapsible: boolean
    collapsedSize: Size
    collapseThreshold: Size
}

const PRECISION = 6

export function fixToPrecision(value: number) {
    return parseFloat(value.toFixed(PRECISION))
}

export function resolveSize(size: Size, rootSize: number) {
    if (typeof size === "number") return fixToPrecision(size)
    if (typeof size === "string" && size.endsWith("px")) {
        if (!rootSize) return 0
        return fixToPrecision(parseFloat(size) / rootSize)
    }
    throw new Error(
        `Sizes must be a number or a string ending with 'px'. Got ${String(size)}`,
    )
}

export function isCollapsed(
    size: number,
    panel: PanelConstraints,
    rootSize: number,
) {
    if (!panel.collapsible) return false
    return fixToPrecision(size) === resolveSize(panel.collapsedSize, rootSize)
}

type Side = "preceding" | "following"

function direction(side: Side, desired: number) {
    if (side === "preceding") {
        return desired >= 0 ? "precedingIncreasing" : "precedingDecreasing"
    }
    return desired >= 0 ? "followingDecreasing" : "followingIncreasing"
}

/**
 * 把 desired 分給一側的面板。靠近分隔條的先吸收，撞到 min/max 再往外。
 * 分不完、而且允許摺疊時，最靠近分隔條的可摺疊面板會收到 collapsedSize，
 * 或從摺疊尺寸彈回 minSize。
 */
function distribute(props: {
    desired: number
    side: Side
    panels: PanelConstraints[]
    sizes: number[]
    collapsible: boolean
    rootSize: number
}) {
    const desired = fixToPrecision(props.desired)
    if (!props.panels.length) {
        return { distributed: 0, sizes: [] as number[], collapsed: false }
    }

    const resizeDirection = direction(props.side, desired)
    let distributed = 0
    const next = props.sizes.slice()
    const forward = props.side === "following"

    for (
        let i = forward ? 0 : props.panels.length - 1;
        forward ? i < props.panels.length : i >= 0;
        forward ? i++ : i--
    ) {
        const panel = props.panels[i]
        const panelSize = props.sizes[i]
        const collapsedSize = resolveSize(panel.collapsedSize, props.rootSize)
        if (panel.collapsible && panelSize === collapsedSize) continue

        const available = fixToPrecision(desired - distributed)
        if (available === 0) break

        if (resizeDirection === "precedingDecreasing") {
            const minSize = resolveSize(panel.minSize, props.rootSize)
            next[i] = Math.max(minSize, panelSize + available)
            distributed += next[i] - panelSize
        } else if (resizeDirection === "followingDecreasing") {
            const minSize = resolveSize(panel.minSize, props.rootSize)
            next[i] = Math.max(minSize, panelSize - available)
            distributed -= next[i] - panelSize
        } else if (resizeDirection === "precedingIncreasing") {
            const maxSize = resolveSize(panel.maxSize, props.rootSize)
            next[i] = Math.min(maxSize, panelSize + available)
            distributed += next[i] - panelSize
        } else {
            const maxSize = resolveSize(panel.maxSize, props.rootSize)
            next[i] = Math.min(maxSize, panelSize - available)
            distributed -= next[i] - panelSize
        }
    }

    distributed = fixToPrecision(distributed)
    if (!props.collapsible || distributed === desired) {
        return { distributed, sizes: next, collapsed: false }
    }

    const panelIndex = props.side === "preceding" ? props.panels.length - 1 : 0
    const panel = props.panels[panelIndex]
    if (!panel.collapsible) {
        return { distributed, sizes: next, collapsed: false }
    }

    const available = fixToPrecision(desired - distributed)
    const panelSize = props.sizes[panelIndex]
    const minSize = resolveSize(panel.minSize, props.rootSize)
    const collapsedSize = resolveSize(panel.collapsedSize, props.rootSize)
    const collapseThreshold = Math.min(
        resolveSize(panel.collapseThreshold, props.rootSize),
        minSize - collapsedSize,
    )
    const collapsedNow = panelSize === collapsedSize
    let collapsed = false

    if (
        resizeDirection === "precedingDecreasing" &&
        !collapsedNow &&
        Math.abs(available) >= collapseThreshold
    ) {
        distributed -= next[panelIndex] - panelSize
        next[panelIndex] = collapsedSize
        distributed += next[panelIndex] - panelSize
        collapsed = true
    } else if (
        resizeDirection === "precedingIncreasing" &&
        collapsedNow &&
        Math.abs(available) >= collapseThreshold
    ) {
        next[panelIndex] = minSize
        if (Math.abs(available) >= minSize - collapsedSize) {
            const maxSize = resolveSize(panel.maxSize, props.rootSize)
            next[panelIndex] = Math.min(maxSize, panelSize + available)
        } else {
            collapsed = true
        }
        distributed += next[panelIndex] - panelSize
    } else if (
        resizeDirection === "followingDecreasing" &&
        !collapsedNow &&
        Math.abs(available) >= collapseThreshold
    ) {
        distributed += next[panelIndex] - panelSize
        next[panelIndex] = collapsedSize
        distributed -= next[panelIndex] - panelSize
        collapsed = true
    } else if (
        resizeDirection === "followingIncreasing" &&
        collapsedNow &&
        Math.abs(available) >= collapseThreshold
    ) {
        next[panelIndex] = minSize
        if (Math.abs(available) >= minSize - collapsedSize) {
            const maxSize = resolveSize(panel.maxSize, props.rootSize)
            next[panelIndex] = Math.min(maxSize, panelSize - available)
        } else {
            collapsed = true
        }
        distributed -= next[panelIndex] - panelSize
    }

    return { distributed: fixToPrecision(distributed), sizes: next, collapsed }
}

type ResizeAction = {
    preceding: PanelConstraints[]
    following: PanelConstraints[]
    negate?: boolean
}

/** 兩側都能消化的位移。某一側摺疊時，另一側跟著接受同一段位移。 */
function distributable(props: {
    desired: number
    sizes: number[]
    collapsible: boolean
    actions: ResizeAction[]
    rootSize: number
}) {
    let result = props.desired >= 0 ? Infinity : -Infinity
    let sizes = props.sizes
    for (const action of props.actions) {
        const desired = action.negate ? -props.desired : props.desired
        const preceding = distribute({
            desired,
            side: "preceding",
            panels: action.preceding,
            sizes: sizes.slice(0, action.preceding.length),
            collapsible: props.collapsible,
            rootSize: props.rootSize,
        })
        const following = distribute({
            desired,
            side: "following",
            panels: action.following,
            sizes: sizes.slice(action.preceding.length),
            collapsible: props.collapsible,
            rootSize: props.rootSize,
        })
        let precedingDelta = preceding.distributed
        let followingDelta = following.distributed
        if (action.negate) {
            precedingDelta = -precedingDelta
            followingDelta = -followingDelta
        }
        if (preceding.collapsed) followingDelta = precedingDelta
        if (following.collapsed) precedingDelta = followingDelta
        const pair =
            props.desired >= 0
                ? Math.min(precedingDelta, followingDelta)
                : Math.max(precedingDelta, followingDelta)
        result =
            props.desired >= 0 ? Math.min(result, pair) : Math.max(result, pair)
        sizes = [...preceding.sizes, ...following.sizes]
    }
    return Number.isFinite(result) ? result : 0
}

function balance(sizes: number[]) {
    if (!sizes.length) return sizes
    const next = sizes.map(fixToPrecision)
    const drift = fixToPrecision(next.reduce((sum, size) => sum + size, 0) - 1)
    if (!drift) return next
    let index = 0
    for (let i = 1; i < next.length; i++) {
        if (next[i] > next[index]) index = i
    }
    next[index] = fixToPrecision(next[index] - drift)
    return next
}

function applyResize(props: {
    sizes: number[]
    collapsible: boolean
    actions: {
        preceding: PanelConstraints[]
        following: PanelConstraints[]
        delta: number
    }[]
    rootSize: number
}) {
    let sizes = props.sizes
    for (const action of props.actions) {
        const preceding = distribute({
            desired: action.delta,
            side: "preceding",
            panels: action.preceding,
            sizes: sizes.slice(0, action.preceding.length),
            collapsible: props.collapsible,
            rootSize: props.rootSize,
        })
        const following = distribute({
            desired: action.delta,
            side: "following",
            panels: action.following,
            sizes: sizes.slice(action.preceding.length),
            collapsible: props.collapsible,
            rootSize: props.rootSize,
        })
        sizes = [...preceding.sizes, ...following.sizes]
    }
    return balance(sizes)
}

export function dragResize(props: {
    delta: number
    precedingCount: number
    panels: PanelConstraints[]
    sizes: number[]
    rootSize: number
}) {
    const preceding = props.panels.slice(0, props.precedingCount)
    const following = props.panels.slice(props.precedingCount)
    if (!preceding.length || !following.length) return props.sizes.slice()
    const delta = distributable({
        desired: props.delta,
        sizes: props.sizes,
        collapsible: true,
        actions: [{ preceding, following }],
        rootSize: props.rootSize,
    })
    return applyResize({
        sizes: props.sizes,
        collapsible: true,
        actions: [{ preceding, following, delta }],
        rootSize: props.rootSize,
    })
}

export function resizePanel(props: {
    delta: number
    strategy: ResizeStrategy
    panelIndex: number
    panels: PanelConstraints[]
    sizes: number[]
    collapsible: boolean
    rootSize: number
}) {
    const panel = props.panels[props.panelIndex]
    if (!panel) return props.sizes.slice()

    let strategy = props.strategy
    if (props.panelIndex === 0) strategy = "following"
    else if (props.panelIndex === props.panels.length - 1)
        strategy = "preceding"

    const before = props.panels.slice(0, props.panelIndex)
    const after = props.panels.slice(props.panelIndex + 1)

    if (strategy === "both") {
        const precedingIncluding = [...before, panel]
        const followingIncluding = [panel, ...after]
        const delta = distributable({
            desired: props.delta / 2,
            sizes: props.sizes,
            collapsible: props.collapsible,
            actions: [
                { preceding: precedingIncluding, following: after },
                {
                    preceding: before,
                    following: followingIncluding,
                    negate: true,
                },
            ],
            rootSize: props.rootSize,
        })
        return applyResize({
            sizes: props.sizes,
            collapsible: props.collapsible,
            actions: [
                { preceding: precedingIncluding, following: after, delta },
                {
                    preceding: before,
                    following: followingIncluding,
                    delta: -delta,
                },
            ],
            rootSize: props.rootSize,
        })
    }

    const preceding = strategy === "preceding" ? before : [...before, panel]
    const following = strategy === "following" ? after : [panel, ...after]
    const desired = strategy === "preceding" ? -props.delta : props.delta
    const delta = distributable({
        desired,
        sizes: props.sizes,
        collapsible: props.collapsible,
        actions: [{ preceding, following }],
        rootSize: props.rootSize,
    })
    return applyResize({
        sizes: props.sizes,
        collapsible: props.collapsible,
        actions: [{ preceding, following, delta }],
        rootSize: props.rootSize,
    })
}

export function computeInitial(
    panels: { initialSize: Size | null }[],
    rootSize: number,
    initialSizes: Size[] = [],
) {
    const resolved = panels.map((panel, index) => {
        const size = panel.initialSize ?? initialSizes[index] ?? null
        if (size == null) return null
        return resolveSize(size, rootSize)
    })
    const missing = resolved.filter(size => size == null).length
    const used = resolved.reduce<number>((sum, size) => sum + (size ?? 0), 0)
    const fill = missing > 0 ? (1 - used) / missing : 0
    let sizes = resolved.map(size => fixToPrecision(size ?? fill))
    if (!sizes.length) return sizes
    const total = sizes.reduce((sum, size) => sum + size, 0)
    if (total === 0) {
        const even = fixToPrecision(1 / sizes.length)
        sizes = sizes.map(() => even)
    } else if (Math.abs(total - 1) > 1e-4) {
        sizes = sizes.map(size => fixToPrecision(size / total))
    }
    const head = sizes.slice(0, -1).reduce((sum, size) => sum + size, 0)
    sizes[sizes.length - 1] = fixToPrecision(1 - head)
    return sizes
}
