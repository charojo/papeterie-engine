import React from 'react';
import { Icon } from "../typography/Icon";
import { cn } from "../../ui/core/cn";

const Breadcrumbs = ({ items, className }) => {
    return (
        <nav className={cn("flex items-center text-sm text-text-muted", className)} aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-2">
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    return (
                        <li key={`${index}-${item.label}-${item.href || ''}`} className="inline-flex items-center">
                            {index > 0 && (
                                <Icon name="chevron_right" size={16} className="mx-1 text-text-subtle" />
                            )}
                            {isLast ? (
                                <span className="ml-1 font-medium text-text-main md:ml-2" aria-current="page">
                                    {item.label}
                                </span>
                            ) : (
                                <a
                                    href={item.href}
                                    className="inline-flex items-center hover:text-text-main hover:underline"
                                    onClick={(e) => {
                                        if (item.onClick) {
                                            e.preventDefault();
                                            item.onClick(e);
                                        }
                                    }}
                                >
                                    {item.icon && <Icon name={item.icon} size={14} className="mr-1" />}
                                    {item.label}
                                </a>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export { Breadcrumbs };
