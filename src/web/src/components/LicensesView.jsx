import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import licenses from '../licenses.json';

export const LicensesView = ({ onBack }) => {
    const [expandedId, setExpandedId] = useState(null);
    const currentYear = new Date().getFullYear();

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onBack();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onBack]);

    // Convert object to array for easier mapping
    const licenseList = Object.entries(licenses).map(([nameVersion, info]) => {
        const atIndex = nameVersion.lastIndexOf('@');
        const name = nameVersion.substring(0, atIndex);
        const version = nameVersion.substring(atIndex + 1);
        return {
            id: nameVersion,
            name,
            version,
            ...info
        };
    });

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    return (
        <div className="flex flex-col h-full bg-base overflow-hidden relative">
            <header className="flex justify-between items-center border-b border-muted p-5 bg-base z-10">
                <div>
                    <h1 className="m-0 text-2xl font-bold flex items-center gap-3">
                        <Icon name="app" variant="roomy" color="var(--color-primary)" />
                        Open Source Licenses
                    </h1>
                    <p className="text-muted m-0 mt-1">
                        Open source software used in this project (frontend and backend).
                    </p>
                </div>
                <Button onClick={onBack} icon="close">Close</Button>
            </header>

            <div className="flex-1 overflow-y-auto p-5 md:p-10">
                <div className="flex flex-col gap-4 max-w-4xl mx-auto">
                    {licenseList.map((pkg) => {
                        const isExpanded = expandedId === pkg.id;
                        return (
                            <div
                                key={pkg.id}
                                className={`rounded-lg border transition-colors overflow-hidden ${isExpanded ? 'border-primary shadow-sm bg-surface' : 'border-border bg-surface'}`}
                            >
                                <button
                                    className="w-full text-left p-4 flex justify-between items-start hover:bg-elevated/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                                    onClick={() => toggleExpand(pkg.id)}
                                    aria-expanded={isExpanded}
                                >
                                    <div>
                                        <h3 className="text-lg font-semibold text-main m-0 flex items-center gap-2">
                                            {pkg.name}
                                            <Icon
                                                name="chevronRight"
                                                size={16}
                                                className={`transition-transform duration-200 text-muted ${isExpanded ? 'rotate-90' : ''}`}
                                            />
                                        </h3>
                                        <span className="text-xs text-muted font-mono">{pkg.version}</span>
                                    </div>
                                    <div className="flex gap-2">
                                        <span className={`px-2 py-1 rounded text-xs font-medium border ${pkg.source === 'frontend' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' : 'bg-green-500/10 text-green-400 border-green-500/30'}`}>
                                            {pkg.source === 'frontend' ? 'Frontend' : 'Backend'}
                                        </span>
                                        <span className="px-2 py-1 rounded bg-elevated text-xs font-medium text-main border border-border">
                                            {pkg.licenses}
                                        </span>
                                    </div>
                                </button>

                                {isExpanded && (
                                    <div className="px-4 pb-4 pt-0 border-t border-muted/50 bg-base">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-sm">
                                            <div>
                                                <h4 className="text-xs font-semibold text-subtle uppercase tracking-wide mb-1">Repository</h4>
                                                {pkg.repository ? (
                                                    <a
                                                        href={pkg.repository}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-primary hover:underline break-all flex items-center gap-1"
                                                    >
                                                        {pkg.repository} <Icon name="scene" variant="tight" size={10} />
                                                    </a>
                                                ) : (
                                                    <span className="text-muted italic">No repository URL provided.</span>
                                                )}
                                            </div>

                                            {pkg.publisher && (
                                                <div>
                                                    <h4 className="text-xs font-semibold text-subtle uppercase tracking-wide mb-1">Publisher</h4>
                                                    <div className="text-main">{pkg.publisher}</div>
                                                    {pkg.email && <div className="text-muted text-xs">{pkg.email}</div>}
                                                    {pkg.url && (
                                                        <a
                                                            href={pkg.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-primary hover:underline text-xs block mt-1"
                                                        >
                                                            {pkg.url}
                                                        </a>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div className="text-center text-muted text-xs mt-8 pb-8">
                        &copy; {currentYear} Generic Corp. All rights reserved.
                    </div>
                </div>
            </div>
        </div>
    );
};
