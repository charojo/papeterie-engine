import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority"
import { cn } from "../core/cn"
import { Icon } from "../typography/Icon"

const buttonVariants = cva(
    "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium ring-offset-bg-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none no-underline",
    {
        variants: {
            variant: {
                default: "bg-surface border border-border text-text-main hover:bg-elevated hover:border-primary",
                primary: "bg-primary text-text-on-primary border border-white/10 shadow-primary hover:brightness-110 hover:-translate-y-[1px] active:translate-y-0",
                secondary: "bg-elevated text-text-main border border-border hover:bg-surface",
                destructive: "bg-danger text-white hover:bg-danger hover:brightness-90",
                ghost: "hover:bg-elevated hover:text-text-main text-text-muted",
                link: "text-primary underline-offset-4 hover:underline",
                icon: "bg-transparent text-text-muted hover:text-text-main hover:bg-elevated p-1.5 btn-icon",
            },
            size: {
                default: "h-10 px-4 py-2",
                sm: "h-8 rounded-md px-3 text-xs",
                lg: "h-11 rounded-md px-8",
                icon: "h-9 w-9 p-0 rounded-full",
                icon_sm: "h-7 w-7 p-0 rounded-full",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
)



const Button = React.forwardRef(({ className, variant, size: sizeProp, asChild = false, loading, icon, iconVariant, isTab, active, isBlock, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const isDisabled = loading || props.disabled

    // Default to size="icon" if variant="icon" is used and no size is provided
    const size = sizeProp || (variant === "icon" ? "icon" : "default");

    return (
        <Comp
            className={cn(buttonVariants({ variant, size, className }), isBlock && "w-full")}
            ref={ref}
            disabled={!asChild ? isDisabled : undefined}
            data-active={active}
            data-is-tab={isTab}
            {...props}
        >
            {!asChild && loading && <Icon name="spinner" className={cn("h-4 w-4 animate-spin", children && "mr-2")} />}
            {!asChild && !loading && icon && <Icon name={icon} variant={iconVariant} className={cn(children && "mr-2")} />}
            {children}
        </Comp>
    )
})
Button.displayName = "Button"

export { Button }
