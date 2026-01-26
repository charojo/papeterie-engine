import React, { useState, useEffect, useCallback } from 'react';

import { Icon } from '../../../ui/typography/Icon';
import { Button } from '../../../ui/layout/Button';

export function ExportDialog({ isOpen, onClose, sceneName, onExport }) {
    const [duration, setDuration] = useState(5.0);
    const [status, setStatus] = useState('idle'); // idle, exporting, success, error
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [error, setError] = useState(null);



    const handleExport = async () => {
        setStatus('exporting');
        setError(null);
        try {
            const result = await onExport({ duration });
            if (result && result.download_url) {
                setDownloadUrl(result.download_url);
                setStatus('success');
            } else {
                throw new Error("Invalid response from server");
            }
        } catch (e) {
            console.error("Export failed:", e);
            setError(e.message || "Export failed");
            setStatus('error');
        }
    };

    const handleClose = useCallback(() => {
        // Reset state on close
        if (status === 'success' || status === 'error') {
            setStatus('idle');
            setDownloadUrl(null);
            setError(null);
        }
        onClose();
    }, [status, onClose]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                handleClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleClose, isOpen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-container">
                <div className="modal-header">
                    <h3>Export Video</h3>
                    <Button variant="icon" onClick={handleClose} icon="close" title="Close" />
                </div>

                <div className="modal-content">
                    {status === 'idle' && (
                        <>
                            <p className="text-muted text-sm m-0">
                                Export <strong>{sceneName}</strong> as an MP4 video.
                            </p>
                            <div className="form-group">
                                <label className="form-label">Duration (seconds)</label>
                                <input
                                    type="number"
                                    value={duration}
                                    onChange={(e) => setDuration(parseFloat(e.target.value))}
                                    min="1"
                                    max="60"
                                    step="0.5"
                                    className="input"
                                />
                            </div>
                            <div className="info-box">
                                <Icon name="info" variant="tight" />
                                <span>Resolution: 1280x720 (HD) @ 30fps</span>
                            </div>
                        </>
                    )}

                    {status === 'exporting' && (
                        <div className="flex flex-col items-center justify-center py-8 gap-4 text-center">
                            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                            <div className="flex flex-col gap-1">
                                <p className="font-medium text-text-main m-0">Rendering video... please wait.</p>
                                <span className="text-muted text-sm">This may take a few seconds per second of video.</span>
                            </div>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="flex flex-col items-center justify-center py-6 gap-4 text-center text-green-500">
                            <Icon name="check" size={48} />
                            <p className="text-lg font-medium m-0">Export Complete!</p>
                            <Button asChild variant="primary" className="w-full sm:w-auto">
                                <a href={downloadUrl} download target="_blank" rel="noreferrer">
                                    Download Video
                                </a>
                            </Button>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="flex flex-col items-center justify-center py-6 gap-4 text-center text-danger">
                            <Icon name="warning" size={48} />
                            <p className="text-lg font-medium m-0">Export Failed</p>
                            <span className="w-full p-2 text-sm bg-danger-muted/10 rounded border border-danger-muted text-danger">
                                {error}
                            </span>
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    {status === 'idle' && (
                        <>
                            <Button variant="secondary" onClick={handleClose}>Cancel</Button>
                            <Button variant="primary" onClick={handleExport}>
                                Start Export
                            </Button>
                        </>
                    )}
                    {(status === 'success' || status === 'error') && (
                        <Button variant="secondary" onClick={handleClose}>
                            Close
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
