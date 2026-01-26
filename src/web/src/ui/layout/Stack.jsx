import * as React from "react"
import { cn } from "../core/cn"

const Stack = React.forwardRef(({ className, align, justify, direction = "col", gap = 4, ...props }, ref) => {
    const directionClass = direction === "row" ? "flex-row" : "flex-col"

    // Gap mapping (0-8 map to standard Tailwind gaps, others passed raw)
    const gapMap = {
        0: "gap-0", 1: "gap-1", 2: "gap-2", 3: "gap-3", 4: "gap-4",
        6: "gap-6", 8: "gap-8", 12: "gap-12"
    }
    const gapClass = gapMap[gap] || `gap-[${gap}px]`

    const alignMap = {
        start: "items-start", center: "items-center", end: "items-end", stretch: "items-stretch"
    }
    const justifyMap = {
        start: "justify-start", center: "justify-center", end: "justify-end", between: "justify-between"
    }

    return (
        <div
            ref={ref}
            className={cn(
                "flex",
                directionClass,
                gapClass,
                align && alignMap[align],
                justify && justifyMap[justify],
                className
            )}
            {...props}
        />
    )
})
Stack.displayName = "Stack"

export { Stack }
