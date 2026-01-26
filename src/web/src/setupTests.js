import '@testing-library/jest-dom';

/* eslint-disable no-undef */
// Global mocks for animation frame methods
global.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 16);
global.cancelAnimationFrame = (id) => clearTimeout(id);

// ResizeObserver Polyfill for tests
global.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
};

// Basic Canvas Context Mock
if (typeof HTMLCanvasElement !== 'undefined') {
    HTMLCanvasElement.prototype.getContext = function () {
        return {
            fillRect: () => { },
            clearRect: () => { },
            getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
            putImageData: () => { },
            createImageData: () => ({ data: new Uint8ClampedArray(0) }),
            setTransform: () => { },
            drawImage: () => { },
            save: () => { },
            restore: () => { },
            beginPath: () => { },
            moveTo: () => { },
            lineTo: () => { },
            closePath: () => { },
            stroke: () => { },
            translate: () => { },
            scale: () => { },
            rotate: () => { },
            arc: () => { },
            fill: () => { },
            measureText: () => ({ width: 0 }),
            transform: () => { },
            rect: () => { },
            clip: () => { },
            createLinearGradient: () => ({ addColorStop: () => { } }),
            createRadialGradient: () => ({ addColorStop: () => { } }),
            fillText: () => { },
            strokeText: () => { },
        };
    };
}

// PointerEvent polyfill for Radix UI
if (!global.PointerEvent) {
    class PointerEvent extends MouseEvent {
        constructor(type, props = {}) {
            super(type, props);
            this.pointerId = props.pointerId || 0;
            this.pointerType = props.pointerType || 'mouse';
        }
    }
    global.PointerEvent = PointerEvent;
}

// Radix UI components sometimes need scrollIntoView
window.HTMLElement.prototype.scrollIntoView = vi.fn();
window.HTMLElement.prototype.releasePointerCapture = vi.fn();
window.HTMLElement.prototype.hasPointerCapture = vi.fn();
