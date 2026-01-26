import * as React from "react"
import { cn } from "../../ui/core/cn"
import { Label } from "../forms/Label"

const FormRow = ({ label, children, error, description, required, className, htmlFor }) => {
    return (
        <div className={cn("space-y-1.5 w-full", className)}>
            {label && (
                <Label htmlFor={htmlFor} className="flex items-center gap-1">
                    {label}
                    {required && <span className="text-danger">*</span>}
                </Label>
            )}
            {children}
            {description && <p className="text-xs text-text-muted">{description}</p>}
            {error && <p className="text-xs text-danger">{error}</p>}
        </div>
    )
}

export { FormRow }
