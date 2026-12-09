import * as React from "react"
import {
    addPropertyControls,
    ControlType,
    RenderTarget,
    useIsStaticRenderer,
} from "framer"

type LoopMode = "erase" | "restart" | "once"
type CanvasState = "complete" | "typing" | "start"
type AlignX = "left" | "center" | "right"
type AlignY = "top" | "center" | "bottom"
type BackgroundStyle = "premium" | "solid" | "none"
type CursorFeel = "sharp" | "premium" | "soft"

type ResponsiveImageValue = {
    src?: string
    srcSet?: string
    alt?: string
}

interface TypewriterGoldReferenceV21Props {
    text: string
    font: React.CSSProperties

    animate: boolean
    loopMode: LoopMode
    speed: number
    canvasState: CanvasState

    textColor: string
    textGlow: boolean
    textGlowColor: string
    textGlowBlur: number

    cursorImage?: ResponsiveImageValue
    showNextLetter: boolean
    cursorFeel: CursorFeel
    cursorWidth: number
    cursorHeight: number
    cursorGap: number
    cursorY: number
    cursorLetterColor: string
    cursorLetterScale: number
    cursorLetterX: number
    cursorLetterY: number
    cursorShadow: boolean
    cursorGlow: boolean
    cursorGlowColor: string
    cursorGlowStrength: number

    backgroundStyle: BackgroundStyle
    backgroundColor: string
    backgroundAccent: string
    panelPadding: number
    panelRadius: number

    alignX: AlignX
    alignY: AlignY
    style?: React.CSSProperties
}

const defaults: Omit<TypewriterGoldReferenceV21Props, "style"> = {
    text: "Design interfaces\nthat feel alive.",
    font: {
        fontSize: 64,
        lineHeight: "1.05em",
        letterSpacing: "-0.055em",
        textAlign: "left",
        fontWeight: 700,
    },

    animate: true,
    loopMode: "erase",
    speed: 7,
    canvasState: "typing",

    textColor: "#090909",
    textGlow: false,
    textGlowColor: "rgba(255, 190, 43, 0.25)",
    textGlowBlur: 18,

    cursorImage: undefined,
    showNextLetter: true,
    cursorFeel: "premium",
    cursorWidth: 0.9,
    cursorHeight: 1.16,
    cursorGap: -0.02,
    cursorY: 0.03,
    cursorLetterColor: "#1A0900",
    cursorLetterScale: 0.62,
    cursorLetterX: -2,
    cursorLetterY: -6,
    cursorShadow: true,
    cursorGlow: true,
    cursorGlowColor: "rgba(255, 184, 28, 0.22)",
    cursorGlowStrength: 0.55,

    backgroundStyle: "none",
    backgroundColor: "#070604",
    backgroundAccent: "rgba(255, 213, 110, 0.12)",
    panelPadding: 40,
    panelRadius: 28,

    alignX: "left",
    alignY: "center",
}

type Phase = "idle" | "type" | "erase" | "hold"

const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value))

const toChars = (value: string) => Array.from(value || "")

function useMounted() {
    const [mounted, setMounted] = React.useState(false)

    React.useEffect(() => {
        setMounted(true)
    }, [])

    return mounted
}

function useReducedMotion() {
    const [reduced, setReduced] = React.useState(false)

    React.useEffect(() => {
        if (typeof window === "undefined") return

        const media = window.matchMedia("(prefers-reduced-motion: reduce)")
        setReduced(media.matches)

        const onChange = () => setReduced(media.matches)

        if (media.addEventListener) {
            media.addEventListener("change", onChange)
            return () => media.removeEventListener("change", onChange)
        }

        media.addListener?.(onChange)
        return () => media.removeListener?.(onChange)
    }, [])

    return reduced
}

function getStaticCount(total: number, state: CanvasState) {
    if (state === "start") return 0
    if (state === "typing") return Math.max(1, Math.round(total * 0.34))
    return total
}

function getSpeedValues(speed: number) {
    const clean = clamp(speed, 1, 10)
    const typeSpeed = Math.round(98 - clean * 8)
    const eraseSpeed = Math.round(typeSpeed * 0.54)

    return {
        typeSpeed: clamp(typeSpeed, 16, 94),
        eraseSpeed: clamp(eraseSpeed, 10, 62),
        startDelay: 260,
        holdDelay: 1150,
        restartDelay: 300,
    }
}

function useMechanicalTypewriter({
    total,
    enabled,
    loopMode,
    speed,
    staticCount,
}: {
    total: number
    enabled: boolean
    loopMode: LoopMode
    speed: number
    staticCount: number
}) {
    const [count, setCount] = React.useState(staticCount)
    const [phase, setPhase] = React.useState<Phase>("idle")
    const [pulse, setPulse] = React.useState(0)

    React.useEffect(() => {
        if (!enabled || total <= 0) {
            setCount(staticCount)
            setPhase("idle")
            return
        }

        let cancelled = false
        let timer: ReturnType<typeof setTimeout> | undefined
        let current = 0

        const { typeSpeed, eraseSpeed, startDelay, holdDelay, restartDelay } =
            getSpeedValues(speed)

        const clear = () => {
            if (timer) clearTimeout(timer)
        }

        const schedule = (callback: () => void, delay: number) => {
            clear()
            timer = setTimeout(callback, Math.max(0, delay))
        }

        const trigger = (nextPhase: Phase) => {
            setPhase(nextPhase)
            setPulse((value) => value + 1)
        }

        const typeNext = () => {
            if (cancelled) return

            current = Math.min(total, current + 1)
            setCount(current)
            trigger("type")

            if (current < total) {
                schedule(typeNext, typeSpeed)
                return
            }

            setPhase("hold")

            if (loopMode === "once") return

            if (loopMode === "restart") {
                schedule(() => {
                    if (cancelled) return
                    current = 0
                    setCount(0)
                    trigger("type")
                    schedule(typeNext, restartDelay)
                }, holdDelay)
                return
            }

            schedule(eraseNext, holdDelay)
        }

        const eraseNext = () => {
            if (cancelled) return

            current = Math.max(0, current - 1)
            setCount(current)
            trigger("erase")

            if (current > 0) {
                schedule(eraseNext, eraseSpeed)
                return
            }

            setPhase("idle")
            schedule(typeNext, restartDelay)
        }

        current = 0
        setCount(0)
        setPhase("idle")
        setPulse((value) => value + 1)
        schedule(typeNext, startDelay)

        return () => {
            cancelled = true
            clear()
        }
    }, [total, enabled, loopMode, speed, staticCount])

    return {
        count: clamp(count, 0, total),
        phase,
        pulse,
    }
}

function FallbackGoldCursor() {
    return (
        <span
            style={{
                position: "absolute",
                inset: "7% 8% 12% 8%",
                borderRadius: "28%",
                background:
                    "radial-gradient(circle at 30% 18%, #fff 0%, rgba(255,255,255,.7) 8%, transparent 28%), conic-gradient(from 215deg at 52% 53%, #fff 0deg, #fff8b7 34deg, #f3b42a 90deg, #b56a00 160deg, #341500 205deg, #b56a00 255deg, #f3b42a 310deg, #fff8b7 360deg)",
                boxShadow:
                    "inset 0 2px 0 rgba(255,255,255,.8), inset 0 -2px 0 rgba(49,18,0,.48), 0 .12em .24em rgba(0,0,0,.24)",
                border: "1px solid #fff1a8",
            }}
        />
    )
}

function ReferenceCursor({
    src,
    nextLetter,
    showNextLetter,
    width,
    height,
    gap,
    y,
    letterColor,
    letterScale,
    letterX,
    letterY,
    shadow,
    glow,
    glowColor,
    glowStrength,
    phase,
    pulse,
    feel,
    animate,
}: {
    src?: string
    nextLetter: string
    showNextLetter: boolean
    width: number
    height: number
    gap: number
    y: number
    letterColor: string
    letterScale: number
    letterX: number
    letterY: number
    shadow: boolean
    glow: boolean
    glowColor: string
    glowStrength: number
    phase: Phase
    pulse: number
    feel: CursorFeel
    animate: boolean
}) {
    const safeLetter =
        nextLetter && nextLetter !== "\n" && nextLetter !== "\t"
            ? nextLetter
            : ""

    const impactAnimation =
        !animate || phase === "idle" || phase === "hold"
            ? undefined
            : phase === "erase"
              ? `tgr21Erase-${feel} 155ms cubic-bezier(.18,.86,.28,1) both`
              : `tgr21Hit-${feel} 175ms cubic-bezier(.16,.92,.22,1) both`

    return (
        <span
            aria-hidden="true"
            style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                marginLeft: `${gap}em`,
                verticalAlign: "-0.18em",
                width: `${Math.max(0.35, width)}em`,
                minWidth: `${Math.max(0.35, width)}em`,
                height: `${Math.max(0.45, height)}em`,
                transform: `translate3d(0, ${y}em, 0)`,
                pointerEvents: "none",
                overflow: "visible",
                background: "transparent",
                flexShrink: 0,
                isolation: "isolate",
            }}
        >
            <span
                key={`cursor-${pulse}-${phase}`}
                style={{
                    position: "absolute",
                    inset: 0,
                    overflow: "visible",
                    background: "transparent",
                    transformOrigin: "50% 70%",
                    animation: impactAnimation,
                    willChange: animate ? "transform" : undefined,
                }}
            >
                {glow && (
                    <span
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            inset: "-9%",
                            borderRadius: "30%",
                            boxShadow: `0 0 ${0.22 * glowStrength}em ${glowColor}`,
                            opacity:
                                phase === "type"
                                    ? 0.9 * glowStrength
                                    : 0.55 * glowStrength,
                        }}
                    />
                )}

                {shadow && (
                    <span
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            left: "12%",
                            right: "10%",
                            bottom: "-0.05em",
                            height: "0.14em",
                            borderRadius: 999,
                            background: "rgba(0,0,0,.22)",
                            filter: "blur(.035em)",
                            zIndex: 0,
                        }}
                    />
                )}

                {src ? (
                    <img
                        src={src}
                        alt=""
                        draggable={false}
                        style={{
                            position: "absolute",
                            inset: 0,
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            display: "block",
                            background: "transparent",
                            userSelect: "none",
                            zIndex: 1,
                        }}
                    />
                ) : (
                    <FallbackGoldCursor />
                )}

                {showNextLetter && (
                    <span
                        style={{
                            position: "absolute",
                            left: "9%",
                            right: "12%",
                            top: "0%",
                            bottom: "15%",
                            zIndex: 3,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: letterColor,
                            WebkitTextFillColor: letterColor,
                            fontWeight: 900,
                            fontSize: `${clamp(letterScale, 0.35, 1.2)}em`,
                            lineHeight: 1,
                            textShadow:
                                "0 1px 0 rgba(255,255,255,.56), 0 -1px 0 rgba(0,0,0,.22)",
                            transform: `translateX(${letterX}%) translateY(${letterY}%)`,
                        }}
                    >
                        {safeLetter}
                    </span>
                )}
            </span>
        </span>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 860
 * @framerIntrinsicHeight 260
 */
export default function TypewriterGoldReferenceV21(
    incomingProps: Partial<TypewriterGoldReferenceV21Props>
) {
    const props = {
        ...defaults,
        ...incomingProps,
        font: {
            ...defaults.font,
            ...(incomingProps.font || {}),
        },
    }

    const mounted = useMounted()
    const reducedMotion = useReducedMotion()
    const isStaticRenderer = useIsStaticRenderer()
    const target = RenderTarget.current()

    const isCanvas = target === RenderTarget.canvas
    const isPreview = target === RenderTarget.preview
    const isExport = target === RenderTarget.export
    const isThumbnail = target === RenderTarget.thumbnail

    const safeText = props.text || defaults.text
    const allChars = React.useMemo(() => toChars(safeText), [safeText])
    const total = allChars.length
    const staticCount = getStaticCount(total, props.canvasState)

    const shouldAnimate =
        props.animate &&
        mounted &&
        isPreview &&
        !isStaticRenderer &&
        !isCanvas &&
        !isExport &&
        !isThumbnail &&
        !reducedMotion &&
        total > 0

    const {
        count: visibleCount,
        phase,
        pulse,
    } = useMechanicalTypewriter({
        total,
        enabled: shouldAnimate,
        loopMode: props.loopMode,
        speed: props.speed,
        staticCount,
    })

    const visibleChars = React.useMemo(
        () => allChars.slice(0, visibleCount),
        [allChars, visibleCount]
    )

    const nextLetter = allChars[visibleCount] || ""

    const justifyContent =
        props.alignX === "left"
            ? "flex-start"
            : props.alignX === "center"
              ? "center"
              : "flex-end"

    const alignItems =
        props.alignY === "top"
            ? "flex-start"
            : props.alignY === "center"
              ? "center"
              : "flex-end"

    const showPanel = props.backgroundStyle !== "none"

    const background =
        props.backgroundStyle === "none"
            ? "transparent"
            : props.backgroundStyle === "solid"
              ? props.backgroundColor
              : `radial-gradient(circle at 18% 10%, ${props.backgroundAccent}, transparent 35%), ${props.backgroundColor}`

    const cursorSrc = props.cursorImage?.src

    return (
        <section
            style={{
                width: "100%",
                height: "100%",
                minWidth: 220,
                minHeight: 120,
                position: "relative",
                display: "flex",
                justifyContent,
                alignItems,
                overflow: "hidden",
                boxSizing: "border-box",
                padding: showPanel ? props.panelPadding : 0,
                borderRadius: showPanel ? props.panelRadius : 0,
                background,
                ...props.style,
            }}
        >
            <style>{`
                @keyframes tgr21Hit-sharp {
                    0% { transform: translate3d(-0.055em, .004em, 0) scaleX(.94) scaleY(1.045); }
                    50% { transform: translate3d(.022em, -.01em, 0) scaleX(1.018) scaleY(.992); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21Hit-premium {
                    0% { transform: translate3d(-0.04em, .005em, 0) scaleX(.955) scaleY(1.035); }
                    42% { transform: translate3d(.016em, -.008em, 0) scaleX(1.014) scaleY(.996); }
                    74% { transform: translate3d(-0.005em, .002em, 0) scaleX(.999) scaleY(1.001); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21Hit-soft {
                    0% { transform: translate3d(-0.026em, .003em, 0) scaleX(.975) scaleY(1.022); }
                    58% { transform: translate3d(.01em, -.005em, 0) scaleX(1.008) scaleY(.998); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21Erase-sharp {
                    0% { transform: translate3d(.055em, .004em, 0) scaleX(.945) scaleY(1.04); }
                    56% { transform: translate3d(-.02em, -.007em, 0) scaleX(1.018) scaleY(.994); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21Erase-premium {
                    0% { transform: translate3d(.04em, .004em, 0) scaleX(.96) scaleY(1.03); }
                    48% { transform: translate3d(-.015em, -.006em, 0) scaleX(1.012) scaleY(.997); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21Erase-soft {
                    0% { transform: translate3d(.026em, .003em, 0) scaleX(.98) scaleY(1.018); }
                    58% { transform: translate3d(-.009em, -.004em, 0) scaleX(1.006) scaleY(.998); }
                    100% { transform: translate3d(0, 0, 0) scale(1); }
                }

                @keyframes tgr21CharIn {
                    from {
                        opacity: 0;
                        transform: translate3d(0, .08em, 0) scale(.99);
                    }
                    to {
                        opacity: 1;
                        transform: translate3d(0, 0, 0) scale(1);
                    }
                }
            `}</style>

            <div
                style={{
                    position: "relative",
                    width: "100%",
                    maxWidth: "100%",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontKerning: "normal",
                    fontVariantLigatures: "contextual common-ligatures",
                    textShadow: props.textGlow
                        ? `0 0 ${props.textGlowBlur}px ${props.textGlowColor}`
                        : "none",
                    ...props.font,
                    color: props.textColor,
                    WebkitTextFillColor: props.textColor,
                }}
            >
                {visibleChars.map((char, index) =>
                    char === "\n" ? (
                        <br key={`br-${index}`} />
                    ) : (
                        <span
                            key={`${index}-${char}`}
                            style={{
                                display: "inline-block",
                                transformOrigin: "50% 70%",
                                color: props.textColor,
                                WebkitTextFillColor: props.textColor,
                                backfaceVisibility: "hidden",
                                WebkitBackfaceVisibility: "hidden",
                                animation:
                                    shouldAnimate &&
                                    phase === "type" &&
                                    index === visibleCount - 1
                                        ? "tgr21CharIn 135ms cubic-bezier(.2,.9,.2,1) both"
                                        : undefined,
                            }}
                        >
                            {char === " " ? "\u00A0" : char}
                        </span>
                    )
                )}

                <ReferenceCursor
                    src={cursorSrc}
                    nextLetter={nextLetter}
                    showNextLetter={props.showNextLetter}
                    width={props.cursorWidth}
                    height={props.cursorHeight}
                    gap={props.cursorGap}
                    y={props.cursorY}
                    letterColor={props.cursorLetterColor}
                    letterScale={props.cursorLetterScale}
                    letterX={props.cursorLetterX}
                    letterY={props.cursorLetterY}
                    shadow={props.cursorShadow}
                    glow={props.cursorGlow}
                    glowColor={props.cursorGlowColor}
                    glowStrength={props.cursorGlowStrength}
                    phase={phase}
                    pulse={pulse}
                    feel={props.cursorFeel}
                    animate={shouldAnimate}
                />
            </div>
        </section>
    )
}

TypewriterGoldReferenceV21.defaultProps = defaults

addPropertyControls(TypewriterGoldReferenceV21, {
    text: {
        type: ControlType.String,
        title: "Text",
        displayTextArea: true,
        defaultValue: defaults.text,
    },
    font: {
        type: ControlType.Font,
        title: "Font",
        defaultValue: defaults.font,
        defaultFontType: "sans-serif",
        defaultFontSize: "64px",
        displayTextAlignment: true,
        displayFontSize: true,
        controls: "extended",
    },

    animate: {
        type: ControlType.Boolean,
        title: "Animate",
        enabledTitle: "On",
        disabledTitle: "Off",
        defaultValue: defaults.animate,
    },
    loopMode: {
        type: ControlType.Enum,
        title: "Loop",
        options: ["erase", "restart", "once"],
        optionTitles: ["Erase", "Restart", "Once"],
        defaultValue: defaults.loopMode,
        hidden: (props) => props.animate === false,
    },
    speed: {
        type: ControlType.Number,
        title: "Speed",
        min: 1,
        max: 10,
        step: 1,
        defaultValue: defaults.speed,
        hidden: (props) => props.animate === false,
    },
    canvasState: {
        type: ControlType.Enum,
        title: "Canvas State",
        options: ["complete", "typing", "start"],
        optionTitles: ["Complete", "Typing", "Start"],
        defaultValue: defaults.canvasState,
    },

    textColor: {
        type: ControlType.Color,
        title: "Text Color",
        defaultValue: defaults.textColor,
    },
    textGlow: {
        type: ControlType.Boolean,
        title: "Text Glow",
        enabledTitle: "On",
        disabledTitle: "Off",
        defaultValue: defaults.textGlow,
    },
    textGlowColor: {
        type: ControlType.Color,
        title: "Glow Color",
        defaultValue: defaults.textGlowColor,
        hidden: (props) => props.textGlow === false,
    },
    textGlowBlur: {
        type: ControlType.Number,
        title: "Glow Blur",
        min: 0,
        max: 80,
        step: 1,
        defaultValue: defaults.textGlowBlur,
        hidden: (props) => props.textGlow === false,
    },

    cursorImage: {
        type: ControlType.ResponsiveImage,
        title: "Cursor Image",
    },
    cursorFeel: {
        type: ControlType.Enum,
        title: "Cursor Feel",
        options: ["sharp", "premium", "soft"],
        optionTitles: ["Sharp", "Premium", "Soft"],
        defaultValue: defaults.cursorFeel,
    },
    showNextLetter: {
        type: ControlType.Boolean,
        title: "Next Letter",
        enabledTitle: "Show",
        disabledTitle: "Hide",
        defaultValue: defaults.showNextLetter,
    },
    cursorWidth: {
        type: ControlType.Number,
        title: "Cursor W",
        min: 0.35,
        max: 1.8,
        step: 0.01,
        defaultValue: defaults.cursorWidth,
    },
    cursorHeight: {
        type: ControlType.Number,
        title: "Cursor H",
        min: 0.45,
        max: 2.1,
        step: 0.01,
        defaultValue: defaults.cursorHeight,
    },
    cursorGap: {
        type: ControlType.Number,
        title: "Cursor Gap",
        min: -0.35,
        max: 0.4,
        step: 0.005,
        defaultValue: defaults.cursorGap,
    },
    cursorY: {
        type: ControlType.Number,
        title: "Cursor Y",
        min: -0.5,
        max: 0.6,
        step: 0.01,
        defaultValue: defaults.cursorY,
    },
    cursorLetterColor: {
        type: ControlType.Color,
        title: "Letter Color",
        defaultValue: defaults.cursorLetterColor,
        hidden: (props) => props.showNextLetter === false,
    },
    cursorLetterScale: {
        type: ControlType.Number,
        title: "Letter Scale",
        min: 0.35,
        max: 1.2,
        step: 0.01,
        defaultValue: defaults.cursorLetterScale,
        hidden: (props) => props.showNextLetter === false,
    },
    cursorLetterX: {
        type: ControlType.Number,
        title: "Letter X %",
        min: -40,
        max: 40,
        step: 1,
        defaultValue: defaults.cursorLetterX,
        hidden: (props) => props.showNextLetter === false,
    },
    cursorLetterY: {
        type: ControlType.Number,
        title: "Letter Y %",
        min: -40,
        max: 40,
        step: 1,
        defaultValue: defaults.cursorLetterY,
        hidden: (props) => props.showNextLetter === false,
    },
    cursorShadow: {
        type: ControlType.Boolean,
        title: "Shadow",
        enabledTitle: "On",
        disabledTitle: "Off",
        defaultValue: defaults.cursorShadow,
    },
    cursorGlow: {
        type: ControlType.Boolean,
        title: "Gold Glow",
        enabledTitle: "On",
        disabledTitle: "Off",
        defaultValue: defaults.cursorGlow,
    },
    cursorGlowColor: {
        type: ControlType.Color,
        title: "Glow Color",
        defaultValue: defaults.cursorGlowColor,
        hidden: (props) => props.cursorGlow === false,
    },
    cursorGlowStrength: {
        type: ControlType.Number,
        title: "Glow Power",
        min: 0,
        max: 2,
        step: 0.05,
        defaultValue: defaults.cursorGlowStrength,
        hidden: (props) => props.cursorGlow === false,
    },

    backgroundStyle: {
        type: ControlType.Enum,
        title: "Background",
        options: ["premium", "solid", "none"],
        optionTitles: ["Premium", "Solid", "None"],
        defaultValue: defaults.backgroundStyle,
    },
    backgroundColor: {
        type: ControlType.Color,
        title: "BG Color",
        defaultValue: defaults.backgroundColor,
        hidden: (props) => props.backgroundStyle === "none",
    },
    backgroundAccent: {
        type: ControlType.Color,
        title: "Accent",
        defaultValue: defaults.backgroundAccent,
        hidden: (props) => props.backgroundStyle !== "premium",
    },
    panelPadding: {
        type: ControlType.Number,
        title: "Padding",
        min: 0,
        max: 120,
        step: 1,
        defaultValue: defaults.panelPadding,
        hidden: (props) => props.backgroundStyle === "none",
    },
    panelRadius: {
        type: ControlType.Number,
        title: "Radius",
        min: 0,
        max: 80,
        step: 1,
        defaultValue: defaults.panelRadius,
        hidden: (props) => props.backgroundStyle === "none",
    },

    alignX: {
        type: ControlType.Enum,
        title: "Align X",
        options: ["left", "center", "right"],
        optionTitles: ["Left", "Center", "Right"],
        defaultValue: defaults.alignX,
    },
    alignY: {
        type: ControlType.Enum,
        title: "Align Y",
        options: ["top", "center", "bottom"],
        optionTitles: ["Top", "Center", "Bottom"],
        defaultValue: defaults.alignY,
    },
})
