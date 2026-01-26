import React, { useState } from 'react';
import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';
import { Select } from '../../../ui/forms/Select';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '../../../ui/overlays/DropdownMenu';

export const SettingsMenu = ({
    theme,
    onThemeChange,
    fontSize,
    onFontSizeChange,
    contrast,
    onContrastChange,
    onResetAll,
    onLogout,
    onOpenDesignSystem,
    onOpenShortcuts,
    onOpenLicenses,
    user
}) => {
    const [isOpen, setIsOpen] = useState(false);



    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <Button variant="icon" title="Settings" aria-label="Settings" icon="settings" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="min-w-[280px]">
                {/* User info with signout */}
                {user && (
                    <div className="px-2 py-2 mb-2 border-b border-border text-xs flex justify-between items-center text-text-muted">
                        <span>
                            Signed in as <strong className="text-text-main">{user.user.username}</strong>
                            {user.type === 'local' && <span className="opacity-60"> (Local)</span>}
                        </span>
                        <button
                            className="underline hover:text-text-main focus:outline-none cursor-pointer bg-transparent border-none p-0 text-inherit"
                            onClick={() => {
                                onLogout();
                                setIsOpen(false);
                            }}
                        >
                            signout
                        </button>
                    </div>
                )}

                {/* Theme Section */}
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
                <div className="px-2 pb-2">
                    <Select
                        value={theme}
                        onChange={(e) => onThemeChange(e.target.value)}
                        className="w-full h-8 text-xs"
                    >
                        <option value="teal">Teal</option>
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                        <option value="stark">Stark</option>
                    </Select>
                </div>

                <DropdownMenuSeparator />

                {/* Combined Contrast Slider */}
                <div className="px-2 py-2">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-semibold text-text-muted uppercase tracking-wide">Contrast</span>
                        <div className="text-xs text-text-muted font-mono">
                            {Math.round(contrast * 100)}%
                        </div>
                    </div>
                    <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={Math.round(contrast * 100)}
                        onChange={(e) => {
                            onContrastChange(parseInt(e.target.value) / 100);
                        }}
                        className="w-full cursor-pointer accent-primary h-1 bg-bg-elevated rounded-lg appearance-none"
                    />
                </div>

                <DropdownMenuSeparator />

                {/* Font Size Selector */}
                <div className="px-2 py-2">
                    <div className="text-xs font-semibold text-text-muted mb-2 uppercase tracking-wide">
                        Text Size
                    </div>
                    <div className="flex gap-1">
                        {['small', 'medium', 'large', 'xl'].map((size) => (
                            <Button
                                key={size}
                                variant={fontSize === size ? 'primary' : 'secondary'}
                                className={`flex-1 p-0 h-7 ${size === 'small' ? 'text-xs' : size === 'large' ? 'text-md' : size === 'xl' ? 'text-lg' : 'text-sm'}`}
                                onClick={() => onFontSizeChange(size)}
                                title={size.charAt(0).toUpperCase() + size.slice(1)}
                            >
                                A
                            </Button>
                        ))}
                    </div>
                </div>

                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={onResetAll} title="Reset all display settings, panel sizes, and toolbar positions">
                    <Icon name="revert" className="mr-2 h-4 w-4" />
                    <span>Reset display options</span>
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => { if (onOpenShortcuts) onOpenShortcuts(); }} title="View keyboard shortcuts">
                    <Icon name="keyboard" className="mr-2 h-4 w-4" />
                    <span>Keyboard Shortcuts</span>
                </DropdownMenuItem>

                <DropdownMenuItem onClick={onOpenDesignSystem} className="text-primary focus:text-primary" title="View visual components and design standards">
                    <Icon name="app" className="mr-2 h-4 w-4" />
                    <span>Design System</span>
                </DropdownMenuItem>

                <DropdownMenuItem onClick={onOpenLicenses} title="View open source licenses">
                    <Icon name="info" className="mr-2 h-4 w-4" />
                    <span>Licenses</span>
                </DropdownMenuItem>

            </DropdownMenuContent>
        </DropdownMenu>
    );
}
