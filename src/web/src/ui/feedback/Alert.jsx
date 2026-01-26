import React from 'react';
import { cn } from "../../ui/core/cn";
import { Icon } from "../typography/Icon";

const alertVariants = {
    info: 'bg-primary-subtle text-primary border-primary-muted',
    warning: 'bg-warning-subtle text-warning-strong border-warning-muted',
    error: 'bg-danger-subtle text-danger border-danger-muted',
    success: 'bg-success-subtle text-success border-success-muted',
};

const iconMap = {
    info: 'info',
    warning: 'warning',
    error: 'error',
    success: 'check_circle',
};

const Alert = ({ variant = 'info', title, children, className, ...props }) => {
    const variantStyles = alertVariants[variant] || alertVariants.info;
    const iconName = iconMap[variant] || 'info';

    return (
        <div
            role="alert"
            className={cn(
                "relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-current",
                variantStyles,
                className
            )}
            {...props}
        >
            <Icon name={iconName} className="h-4 w-4" />
            <div className="pl-7">
                {title && <h5 className="mb-1 font-medium leading-none tracking-tight">{title}</h5>}
                <div className="text-sm [&_p]:leading-relaxed">
                    {children}
                </div>
            </div>
        </div>
    );
};

export { Alert };
