import * as React from "react"
import { cn } from "../../ui/core/cn"

const Inline = React.forwardRef(({ className, align, justify, gap = 4, wrap = false, ...props }, ref) => {
    // Gap mapping
    const gapMap = {
        0: "gap-0", 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4",
        6: "gap-6", 8: "gap-8", 12: "gap-12"
    }
    const gapClass = gapMap[gap] || `gap-[${gap}px]`

    const alignMap = {
        start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch", baseline: "items-baseline"
    }
    const justifyMap = {
        start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between", around: "justify-around"
    }

    return (
        <div
            ref={ref}
            className={cn(
                "flex flex-row",
                wrap && "flex-wrap",
                gapClass,
                align && alignMap[align],
                justify && justifyMap[justify],
                className
            )}
            {...props}
        />
    )
})
Inline.displayName = "Inline"

export { Inline }
