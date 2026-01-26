import React, { useEffect } from 'react';
import { Button } from '../ui/layout/Button';
import { Icon } from '../ui/typography/Icon';

export const StandardViewLayout = ({
    title,
    icon = "app",
    description,
    onClose,
    children,
    actions,
    footer
}) => {

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (onClose) onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div className="flex flex-col h-full bg-base overflow-hidden relative animate-in fade-in duration-300">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between border-b border-border p-5 bg-base/95 backdrop-blur z-20 gap-4 md:gap-0 sticky top-0 shadow-sm shrink-0">
                <div className="min-w-0 flex-1">
                    <h1 className="m-0 text-xl md:text-2xl font-bold flex items-center gap-4">
                        <Icon name={icon} variant="roomy" className="text-primary mr-4" />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-text-main to-text-subtle truncate">
                            {title}
                        </span>
                    </h1>
                    {description && (
                        <p className="text-muted text-sm m-0 mt-1 max-w-2xl truncate">
                            {description}
                        </p>
                    )}
                </div>

                <div className="flex items-start md:items-center gap-6 w-full md:w-auto self-start md:self-center">
                    {actions && <div className="flex-1 w-full md:w-auto">{actions}</div>}
                    <Button
                        onClick={onClose}
                        variant="secondary"
                        className="shrink-0"
                        aria-label="Close"
                    >
                        Close
                    </Button>
                </div>
            </header>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                <div className="max-w-6xl mx-auto h-full flex flex-col">
                    {children}
                </div>
            </div>

            {/* Optional Footer */}
            {footer && (
                <footer className="shrink-0 border-t border-border/30 p-4 text-center text-xs text-muted bg-base/50 backdrop-blur-sm">
                    {footer}
                </footer>
            )}
        </div>
    );
};
