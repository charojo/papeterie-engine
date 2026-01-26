import React, { useEffect } from 'react';
import { Button } from '../ui/layout/Button';


export const StandardViewLayout = ({
    title,

    description,
    onClose,
    children,
    actions,
    footer,
    contentRef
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
        <div className="flex flex-col h-full bg-base overflow-hidden relative">
            {/* Header */}
            <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-bg-surface-glass backdrop-blur-md sticky top-0 z-20 shrink-0">
                <div className="min-w-0 flex-1 flex flex-col justify-center">
                    <h1 className="m-0 text-xl font-bold tracking-tight text-text-main truncate">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-text-muted text-sm m-0 mt-0.5 max-w-2xl truncate">
                            {description}
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    {actions && <div className="flex items-center gap-3">{actions}</div>}
                    <Button
                        onClick={onClose}
                        variant="secondary"
                        size="sm"
                        className="shrink-0"
                        aria-label="Close"
                    >
                        Close
                    </Button>
                </div>
            </header>

            {/* Scrollable Content */}
            <div ref={contentRef} className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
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
