import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Layer, EventType, CoordinateType } from '../Layer';

// Mock canvas and ImageData
global.document = {
    createElement: vi.fn(() => ({
        getContext: vi.fn(() => ({
            drawImage: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            fillRect: vi.fn(),
            getImageData: vi.fn((x, y, w, h) => {
                // Create a mock wave: top at y=10
                const data = new Uint8ClampedArray(w * h * 4);
                // Fill with transparent by default
                // Fill bottom half with opaque
                for (let row = 0; row < h; row++) {
                    for (let col = 0; col < w; col++) {
                        if (row >= 10) {
                            data[(row * w + col) * 4 + 3] = 255;
                        } else {
                            data[(row * w + col) * 4 + 3] = 0;
                        }
                    }
                }
                return { data, width: w, height: h };
            })
        })),
        width: 100,
        height: 100
    }))
};

describe('Layer', () => {
    let mockImage;
    beforeEach(() => {
        mockImage = {
            width: 100,
            height: 100,
            naturalWidth: 100,
            naturalHeight: 100
        };
    });

    describe('Initialization', () => {
        it('calculates _getBaseY correctly for center anchor', () => {
            const layer = new Layer({ vertical_percent: 0.5 }, mockImage);
            expect(layer._getBaseY(1000)).toBe(450); // (0.5 * 1000) - (100 / 2)
        });

        it('calculates _getBaseY correctly with height_scale', () => {
            const layer = new Layer({ vertical_percent: 0.5, height_scale: 0.2 }, mockImage);
            // imgH = 1000 * 0.2 = 200
            // baseY = 1000 * 0.5 = 500
            // return 500 - (200 / 2) = 400
            expect(layer._getBaseY(1000)).toBe(400);
        });

        it('calculates _getBaseX correctly with horizontal_percent', () => {
            const layer = new Layer({ horizontal_percent: 0.25 }, mockImage);
            // screenW = 2000
            // baseX = 2000 * 0.25 = 500
            // imgW = 100
            // result = 500 - (100 / 2) = 450
            expect(layer._calculateBaseX(2000, 1000, 0.25)).toBe(450);
            expect(layer._getBaseX(2000, 1000)).toBe(450);
        });

        it('handles string inputs for numeric properties', () => {
            const config = {
                z_depth: "10",
                scale: "1.5",
                x_offset: "100",
                y_offset: "50",
                rotation: "45",
                scroll_speed: "0.5"
            };
            const layer = new Layer(config, mockImage);
            expect(layer.z_depth).toBe(10);
            expect(typeof layer.z_depth).toBe('number');
            expect(layer._baseScale).toBe(1.5);
            expect(layer.x_offset).toBe(100);
            expect(layer.y_offset).toBe(50);
            expect(layer._baseRotation).toBe(45);
            expect(layer.scroll_speed).toBe(0.5);
        });
    });

    describe('Event Runtimes', () => {
        it('applies Oscillate behavior', () => {
            const config = {
                behaviors: [{
                    type: EventType.OSCILLATE,
                    frequency: 1.0,
                    amplitude: 10.0,
                    coordinate: CoordinateType.Y
                }]
            };
            const layer = new Layer(config, mockImage);

            // at t=0.25s (1/4 cycle), sin should be 1.0 * amplitude
            const tf = layer.getTransform(1000, 1000, 0.25, 0.25); // dt, elapsed
            // Note: Our implementation increments timeAccum by dt.
            // But getTransform logic calls runtime.apply(this, dt, transform).
            // OscillateRuntime uses this.timeAccum += dt.
            // So if we pass dt=0.25, timeAccum becomes 0.25.

            // Base Y (center) = 500 - 50 = 450
            // Offset = sin(0.25 * 1 * 2pi) * 10 = sin(pi/2) * 10 = 10
            expect(tf.y).toBeCloseTo(10.0, 4);
        });

        it('applies Drift behavior', () => {
            const config = {
                behaviors: [{
                    type: EventType.DRIFT,
                    velocity: 100.0,
                    coordinate: CoordinateType.Y
                }]
            };
            const layer = new Layer(config, mockImage);

            // 1 second => +100 drift
            const tf = layer.getTransform(1000, 1000, 1.0, 1.0);

            expect(tf.y).toBe(100.0);
        });

        it('applies Pulse behavior (opacity)', () => {
            const config = {
                behaviors: [{
                    type: EventType.PULSE,
                    frequency: 1.0,
                    min_value: 0.5,
                    max_value: 1.0,
                    coordinate: CoordinateType.OPACITY
                }]
            };
            const layer = new Layer(config, mockImage);

            // t = 0.5s -> cycle = 0.5 -> sin(pi) = 0?
            // Pulse logic: value = (sin(cycle * 2pi) + 1)/2
            // t=0.0 -> sin(0)=0 -> val=0.5 -> final=0.5 + 0.5(0.5) = 0.75?
            // Wait, (0 + 1)/2 = 0.5.
            // finalVal = min + (0.5 * (max-min)) = 0.5 + 0.25 = 0.75

            // t=0.25 -> sin(pi/2)=1 -> val=1.0 -> final=0.5 + 0.5 = 1.0
            // t=0.75 -> sin(3pi/2)=-1 -> val=0 -> final=0.5 + 0 = 0.5

            const tf = layer.getTransform(1000, 1000, 0.75, 0.75);
            expect(tf.opacity).toBeCloseTo(0.5, 4);
        });
    });

    describe('Location Interpolation', () => {
        it('interpolates between keyframes', () => {
            const config = {
                behaviors: [
                    // Use time_offset > 0 for keyframes (time_offset: 0 is treated as base position)
                    { type: 'location', time_offset: 0.01, x: 0, y: 0, interpolate: true },
                    { type: 'location', time_offset: 2, x: 100, y: 100, interpolate: true }
                ]
            };
            const layer = new Layer(config, mockImage);

            // at t=1.0 (~50% between 0.01 and 2)
            const tf = layer.getTransform(1000, 1000, 0.0, 1.0);
            // Slightly less than 50 due to keyframe starting at 0.01
            expect(tf.x).toBeCloseTo(50.0, 0);
            expect(tf.y).toBeCloseTo(50.0, 0);
        });

        it('holds last keyframe value after time passes', () => {
            const config = {
                behaviors: [
                    { type: 'location', time_offset: 0.01, x: 0, y: 0 },
                    { type: 'location', time_offset: 2, x: 100, y: 100 }
                ]
            };
            const layer = new Layer(config, mockImage);

            // at t=3.0
            const tf = layer.getTransform(1000, 1000, 0.0, 3.0);
            expect(tf.x).toBeCloseTo(100.0);
        });

        it('interpolates horizontal_percent', () => {
            const config = {
                behaviors: [
                    { type: 'location', time_offset: 0.01, horizontal_percent: 0.0, interpolate: true },
                    { type: 'location', time_offset: 2, horizontal_percent: 1.0, interpolate: true }
                ]
            };
            const layer = new Layer(config, mockImage);

            // at t=1.0 (~50%) -> hp≈0.5
            // screenW=1000. baseX = 1000 * ~0.5 - 50 ≈ 450
            const tf = layer.getTransform(1000, 1000, 0.0, 1.0);
            expect(tf.base_x).toBeCloseTo(447.5, 0);
            expect(tf.horizontal_percent).toBeCloseTo(0.497, 2);
        });
    });

    describe('Interaction & Hit Testing', () => {
        it('samples Y-at-X accurately with scaling', () => {
            const layer = new Layer({
                vertical_percent: 0.5,
                height_scale: 1.0, // imgH = screenH
                y_offset: 100
            }, mockImage);

            // baseY = (0.5 * 1000) - (1000 / 2) = 0
            // from static logic, x_offset is 0 from config
            const y = layer.getYAtX(1000, 1000, 0, 50, 0);
            expect(y).toBe(200);
        });

        it('containsPoint returns true for hit', () => {
            // For drawX = ((scrollOffset) % wrapW) - imgW to put image at X=50
            // screenW=1000, imgW=100 -> wrapW=1100.
            // (scrollOffset % 1100) - 100 = 50 => scrollOffset % 1100 = 150.
            // So x_offset should be 150.
            // drawX = scrollOffset = x_offset (since scroll=0)
            const layer = new Layer({ x_offset: 50, y_offset: 50 }, mockImage);
            // BaseY = 450. Y Offset = 50 -> 500.
            // Img w=100, h=100.
            // Rect: x=[50, 150], y=[500, 600]

            // Point inside
            expect(layer.containsPoint(100, 550, 1000, 1000, 0)).toBe(true);
            // Point outside
            expect(layer.containsPoint(10, 550, 1000, 1000, 0)).toBe(false);
        });

        it('handles tiling in containsPoint', () => {
            const layer = new Layer({ tile_horizontal: true, y_offset: 0 }, mockImage);
            // BaseY = 450.
            // Tiled horizontally repeatedly.

            // x=50 (1st tile)
            expect(layer.containsPoint(50, 480, 1000, 1000, 0)).toBe(true);
            // x=150 (2nd tile)
            expect(layer.containsPoint(150, 480, 1000, 1000, 0)).toBe(true);
        });
    });

    describe('Environmental Reaction (Draw)', () => {
        it('handles tilt_lift_factor in draw', () => {
            const boatLayer = new Layer({
                sprite_name: 'boat',
                vertical_percent: 0.5,
                environmental_reaction: {
                    reaction_type: 'pivot_on_crest',
                    target_sprite_name: 'wave1',
                    vertical_follow_factor: 1.0,
                    tilt_lift_factor: 2.0
                }
            }, mockImage);

            const envLayer = {
                getYAtX: vi.fn(() => 500)
            };

            const ctx = {
                drawImage: vi.fn(),
                save: vi.fn(),
                restore: vi.fn(),
                translate: vi.fn(),
                rotate: vi.fn(),
                fillRect: vi.fn()
            };

            // First draw to initialize tilt
            boatLayer.draw(ctx, 1000, 1000, 0, 0, null, envLayer);

            // Mock a tilt change
            boatLayer.currentTilt = 10;

            // Draw again
            boatLayer.draw(ctx, 1000, 1000, 0, 0.016, null, envLayer);

            // desiredY = 500 + 0 - (100 * (1 - 1)) = 500
            // lift = 10 * 2.0 = 20
            // desiredY = 500 - 20 = 480
            // Smoothing moves towards 480.
            expect(boatLayer._currentYPhys).toBeLessThan(500);
        });
    });

    describe('Interaction Methods', () => {
        it('identifies handles at point', () => {
            const layer = new Layer({ x_offset: 100, y_offset: 100 }, mockImage);
            layer.isSelected = true;
            layer.is_background = false;

            // BaseY = 450 + 100 = 550. BaseX = 0 + 100 = 100.
            // Img w=100. Center = 100 + 50 = 150, 550 + 50 = 600.

            // Top Left Handle: x=-50, y=-50 relative to center (150, 600) -> (100, 550)?
            // getHandleAtPoint checks lx, ly relative to center rotated.
            // lx = x - cx.
            // TL handle is at -w/2, -h/2 = -50, -50.
            // So x should be cx - 50 = 100, y should be cy - 50 = 550.

            const handle = layer.getHandleAtPoint(100, 550, 1000, 1000, 0);
            expect(handle).toEqual({ type: 'scale', id: 'tl' });

            // Rotate Handle: Top Center - 25px.
            // Top Center is 0, -50.
            // Rotate is 0, -75.
            // x = 150, y = 600 - 75 = 525.
            const rotHandle = layer.getHandleAtPoint(150, 525, 1000, 1000, 0);
            expect(rotHandle).toEqual({ type: 'rotate' });
        });

        it('does not show handles if not selected or background', () => {
            const layer = new Layer({}, mockImage);
            layer.isSelected = false;
            expect(layer.getHandleAtPoint(0, 0, 1000, 1000, 0)).toBeNull();

            layer.isSelected = true;
            layer.is_background = true;
            expect(layer.getHandleAtPoint(0, 0, 1000, 1000, 0)).toBeNull();
        });

        it('sets rotation correctly', () => {
            const layer = new Layer({}, mockImage);
            layer.setRotation(45);
            expect(layer.config.rotation).toBe(45);

            // With keyframes
            layer.config.behaviors = [{ type: 'location', time_offset: 2, rotation: 0 }];
            layer.setRotation(90, 2.05); // near 2
            expect(layer.config.behaviors[0].rotation).toBe(90);
        });

        it('sets scale correctly', () => {
            const layer = new Layer({}, mockImage);
            layer.setScale(2.0);
            expect(layer._baseScale).toBe(2.0);
            expect(layer.config.scale).toBe(2.0);

            // With keyframes
            layer.config.behaviors = [{ type: 'location', time_offset: 1, scale: 1 }];
            layer.setScale(3.0, 1.05);
            expect(layer.config.behaviors[0].scale).toBe(3.0);
        });

        it('draws handles when selected', () => {
            const layer = new Layer({ x_offset: 100, y_offset: 100 }, mockImage);
            layer.isSelected = true;
            layer.is_background = false;

            const ctx = {
                drawImage: vi.fn(),
                save: vi.fn(),
                restore: vi.fn(),
                translate: vi.fn(),
                rotate: vi.fn(),
                fillRect: vi.fn(),
                strokeRect: vi.fn(),
                setLineDash: vi.fn(),
                beginPath: vi.fn(),
                arc: vi.fn(),
                fill: vi.fn(),
                stroke: vi.fn(),
                moveTo: vi.fn(),
                lineTo: vi.fn()
            };

            // Draw
            layer.draw(ctx, 1000, 1000, 0, 0, 0.016, null);

            // Expect handles to be drawn
            // strokeRect is used for bounding box
            expect(ctx.strokeRect).toHaveBeenCalled();
            // arc is used for handles
            expect(ctx.arc).toHaveBeenCalled();

            // Test Horizontal Tiling Draw Logic
            const tileLayer = new Layer({ tile_horizontal: true, x_offset: 0 }, mockImage);
            tileLayer.isSelected = true;
            // Mock ctx again to clear
            const ctx2 = { ...ctx, drawImage: vi.fn(), strokeRect: vi.fn() };

            tileLayer.draw(ctx2, 1000, 1000, 0, 0, 0.016, null);
            // Should draw multiple times
            expect(ctx2.drawImage.mock.calls.length).toBeGreaterThan(1);
            // Should draw handles multiple times
            expect(ctx2.strokeRect.mock.calls.length).toBeGreaterThan(1);
        });

        it('handles setPosition', () => {
            const layer = new Layer({}, mockImage);
            layer.setPosition(123, 456);
            expect(layer.x_offset).toBe(123);
            expect(layer.y_offset).toBe(456);
        });

        it('handles fill_down in _processImage', () => {
            // Need to spy on document.createElement or verify canvas creation
            // _processImage is called in constructor.

            // Mock context to return pixel data for fill color
            // We already mocked global.document.createElement above with getImageData
            // returning valid data.

            const layer = new Layer({ fill_down: true }, mockImage);
            expect(layer.fill_down).toBe(true);
            expect(layer.fillColor).toBeDefined();
            // Default mock data has alpha 0 or 255.
            // Our mock getImageData sets alpha 255 for row >= 10.
            // h=100. row 99 >= 10 -> alpha 255.

            // Check if fillRect called during draw
            const ctx = {
                drawImage: vi.fn(),
                fillRect: vi.fn(),
                getImageData: vi.fn(() => ({ data: [0, 0, 0, 255] }))
            };
            // We can't easily inject ctx into _processImage without full DOM mock
            // But we can check if fillRect is called during draw calls for fill_down layer.

            // Inject processed image simply
            layer.processedImage = { width: 100, height: 100 };
            layer.fillColor = 'rgba(0,0,0,1)';

            layer.draw(ctx, 1000, 1000, 0, 0, 0.016);
            expect(ctx.fillRect).toHaveBeenCalled();
        });
    });
});
