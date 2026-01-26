import { useState, useCallback } from 'react';

const SCENE_DURATION = 30;

export function useAnimationState(initialTime = 0, initialIsPlaying = false) {
    const [currentTime, setCurrentTime] = useState(initialTime);
    const [isPlaying, setIsPlaying] = useState(initialIsPlaying);

    const togglePlay = useCallback(() => {
        setIsPlaying(prev => !prev);
    }, []);

    const handleTimeUpdate = useCallback((newTime) => {
        setCurrentTime(newTime >= SCENE_DURATION ? 0 : newTime);
    }, []);

    // NOTE: Actual animation loop is often driven by the Theatre.js engine or a requestAnimationFrame loop.
    // In the current architecture, TheatreStage drives the time updates when playing via its own internal loop and calls onTimeUpdate.
    // So this hook mainly manages the React state that is shared.

    return {
        currentTime,
        setCurrentTime: handleTimeUpdate,
        isPlaying,
        setIsPlaying,
        togglePlay,
        duration: SCENE_DURATION
    };
}
