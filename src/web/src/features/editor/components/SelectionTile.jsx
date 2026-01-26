import React from 'react';
import { Icon } from '../../../ui/typography/Icon';

export function SelectionTile({ icon, title, selected, onClick, 'data-testid': testId }) {
    return (
        <button
            type="button"
            className={`card glass selection-tile ${selected ? 'selected' : ''}`}
            onClick={onClick}
            data-testid={testId}
            aria-pressed={selected}
        >
            <Icon name={icon} size={48} />
            <h3 className="m-0">{title}</h3>
        </button>
    );
}
