// ## @DOC
// # ### Papeterie Engine: Web Dashboard
// # This React application provides a "Director's Console" for the Paper Theatre.
// # Key features:
// # - **Scene View**: A live, interactive canvas for arranging 2D sprites.
// # - **Timeline Editor**: Frame-by-frame control over animation behaviors.
// # - **AI Prompt Console**: Direct interface with the Gemini compiler.
import React, { useState, useEffect, useCallback } from 'react';
import { Toaster, toast } from 'sonner';
import { SceneDetailView } from './components/SceneDetailView';
import { Icon } from './components/Icon';
import { Button } from './components/Button';
import { SettingsMenu } from './components/SettingsMenu';
import { SceneSelectionDialog } from './components/SceneSelectionDialog';
import { TopBar } from './components/TopBar';
// KeymapHelpDialog import removed
import { usePersistentState } from './hooks/usePersistentState';
import { LoginView } from './components/LoginView';
import { PromptsView } from './components/PromptsView';
import { CreateView } from './components/CreateView';
import { SpriteReviewStep } from './components/SpriteReviewStep';
import { KeymapView } from './components/KeymapView';
import { DesignSystemView } from './components/DesignSystemView';
import { LicensesView } from './components/LicensesView';
import { SelectionTile } from './components/SelectionTile';
import { CollapsibleSection } from './components/CollapsibleSection';
import { API_BASE, fetchWithTimeout } from './config';
import './App.css';

window.API_BASE = API_BASE;

function App() {
  const [sprites, setSprites] = useState([]);
  const [scenes, setScenes] = useState([]);
  const [selectedItem, setSelectedItem] = usePersistentState('papeterie-selected-item', null);
  const [view, setView] = usePersistentState('papeterie-view', 'scene-selection');
  const [previousView, setPreviousView] = useState(null);
  const [isExpanded, setIsExpanded] = usePersistentState('papeterie-is-expanded', false);

  const [user, setUser] = usePersistentState('papeterie-user', null);
  // showShortcuts state removed
  const [pendingSceneName, setPendingSceneName] = useState(null);  // For sprite review flow

  // Per-theme contrast defaults
  const THEME_CONTRAST_DEFAULTS = {
    teal: 0.74,
    dark: 0.64,
    light: 0.50,
    stark: 0.64
  };

  // Theme state with migration from 'blue' to 'teal'
  const [theme, setThemeRaw] = usePersistentState('papeterie-theme', 'teal');
  const setTheme = useCallback((newTheme) => {
    // Migrate 'blue' to 'teal'
    setThemeRaw(newTheme === 'blue' ? 'teal' : newTheme);
  }, [setThemeRaw]);

  // Per-theme contrast overrides (user adjustments saved per theme)
  const [contrastOverrides, setContrastOverrides] = usePersistentState('papeterie-contrast-overrides', {});

  // Compute current contrast: user override > theme default
  const activeTheme = theme === 'blue' ? 'teal' : (theme === 'contrast' ? 'stark' : theme);
  const contrast = contrastOverrides[activeTheme] ?? THEME_CONTRAST_DEFAULTS[activeTheme] ?? 0.60;

  // Handler that saves per-theme
  const handleContrastChange = useCallback((value) => {
    setContrastOverrides(prev => ({ ...prev, [activeTheme]: value }));
  }, [activeTheme, setContrastOverrides]);

  const [fontSize, setFontSize] = usePersistentState('papeterie-font-size', 'medium'); // small, medium, large, xl
  const [storageMode, setStorageMode] = useState('LOCAL');
  const [isInitializing, setIsInitializing] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);

  const [contextualActions, setContextualActions] = useState(null);



  const handleOpenSprite = useCallback((spriteName) => {
    const sprite = sprites.find(s => s.name === spriteName);
    if (sprite) {
      /* No-op: Sprite navigation disabled in favor of scene-only flow */
      console.log("Sprite open requested for", spriteName);
    } else {
      console.warn("Could not find sprite:", spriteName);
    }
  }, [sprites]);

  const handleLogout = () => {
    setUser(null);
    setSelectedItem(null);
  };

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.style.colorScheme = activeTheme === 'light' ? 'light' : 'dark';
    document.documentElement.style.setProperty('--contrast-factor', contrast);
  }, [activeTheme, contrast]);

  // Apply font size to document
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [fontSize]);

  const fetchData = useCallback(async () => {
    // Skip fetching if backend is unavailable
    if (!backendAvailable) return;
    if (!user && storageMode !== 'LOCAL') return;

    try {
      const headers = user ? { 'Authorization': `Bearer ${user.access_token}` } : {};
      const [spriteRes, sceneRes] = await Promise.all([
        fetch(`${API_BASE}/sprites`, { headers }),
        fetch(`${API_BASE}/scenes`, { headers })
      ]);

      const spriteData = await spriteRes.json();
      const sceneData = await sceneRes.json();

      // Alphabetize
      spriteData.sort((a, b) => a.name.localeCompare(b.name));
      sceneData.sort((a, b) => a.name.localeCompare(b.name));

      console.log(`[App:fetchData] Data fetched: ${spriteData.length} sprites, ${sceneData.length} scenes`);
      console.log(`[App:fetchData] Sprite names:`, spriteData.map(s => s.name));
      setSprites(spriteData);
      setScenes(sceneData);

      // Refresh selected item from new data if it exists
      if (selectedItem) {
        console.log(`[App:fetchData] Refreshing selected item: ${selectedItem.name}`);
        const typeList = view === 'sprite-detail' ? spriteData : sceneData;
        const freshItem = typeList.find(i => i.name === selectedItem.name);
        if (freshItem) {
          setSelectedItem(freshItem);
        } else {
          console.warn(`[App:fetchData] Selected item '${selectedItem.name}' NOT FOUND in refreshed data!`);
        }
      }

    } catch (e) {
      console.error("[App:fetchData] Failed to fetch data", e);
      toast.error("Failed to fetch data", { description: e.message });
    }
  }, [user, storageMode, selectedItem, view, setSelectedItem, backendAvailable]);

  const handleDeleteScene = useCallback(() => {
    setSelectedItem(null);
    setView('scene-selection');
    // Refresh scenes list to remove the deleted scene from UI
    fetchData();
  }, [setSelectedItem, setView, fetchData]);

  const updateAssetLocal = useCallback((type, assetName, newConfig) => {
    if (type === 'sprite') {
      setSprites(prev => prev.map(s => s.name === assetName ? { ...s, metadata: newConfig } : s));
      if (selectedItem?.name === assetName && view === 'sprite-detail') {
        setSelectedItem(prev => ({ ...prev, metadata: newConfig }));
      }
    } else {
      setScenes(prev => prev.map(s => s.name === assetName ? { ...s, config: newConfig } : s));
      if (selectedItem?.name === assetName && view === 'scene-detail') {
        setSelectedItem(prev => ({ ...prev, config: newConfig }));
      }
    }
  }, [selectedItem, view, setSelectedItem]);

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchWithTimeout(`${API_BASE}/config`, {}, 5000);
        const config = await res.json();
        setStorageMode(config.storage_mode);
        setBackendAvailable(true);
      } catch (e) {
        // Gracefully fall back to LOCAL mode when backend is unavailable
        // This prevents console spam when running frontend-only or during backend startup
        if (e.message === 'Request timed out' || e.message?.includes('Failed to fetch')) {
          console.warn('Backend unavailable, running in offline mode with LOCAL storage');
        } else {
          console.error('Failed to load config', e);
        }
        setBackendAvailable(false);
        setStorageMode('LOCAL');
      } finally {
        setIsInitializing(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!isInitializing) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitializing, user]);

  if (isInitializing) {
    return (
      <div className="app-loading-container">
        <div className="animate-spin"><Icon name="generate" size={48} color="var(--color-primary)" /></div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={(userData) => setUser(userData)} storageMode={storageMode} />;
  }


  // Prevent blank screen: if view requires selectedItem but none exists, redirect
  const effectiveView = (view === 'scene-detail' || view === 'sprite-detail') && !selectedItem
    ? 'scene-selection'
    : view;

  const appTitle = (effectiveView === 'scene-detail' || effectiveView === 'sprite-detail') && selectedItem ? selectedItem.name : "Papeterie";

  return (
    <div className="app-container">
      <TopBar
        title={appTitle}
        leftContent={null}
        rightContent={
          <div className="top-bar-right-content">
            {/* 1. Play (Far Left) */}
            {contextualActions?.play && (
              <div className="contextual-play-group">
                {contextualActions.play}
                <div className="contextual-divider" />
              </div>
            )}

            {/* 2. Middle Group (Search, Open, Share, Trash) */}
            <div className="contextual-middle-group">
              {contextualActions?.search}
              <Button
                variant="icon"
                onClick={() => setView('scene-selection')}
                title="Create/Open a Scene"
                icon="scene"
              />
              {contextualActions?.right}
            </div>

            <div className="contextual-divider" />

            {/* Settings & User Profile */}
            <SettingsMenu
              theme={activeTheme}
              onThemeChange={setTheme}
              fontSize={fontSize}
              onFontSizeChange={setFontSize}
              contrast={contrast}
              onContrastChange={handleContrastChange}
              onResetAll={() => {
                // Reset all persisted layout and contrast settings
                setContrastOverrides({});
                setFontSize('medium');
                localStorage.removeItem('papeterie-panel-split');
                localStorage.removeItem('papeterie-theatre-timeline-split');
                localStorage.removeItem('papeterie-toolbar-camera-pos');
                localStorage.removeItem('papeterie-toolbar-sprite-pos');
                window.location.reload(); // Reload to apply
              }}
              onLogout={handleLogout}
              onOpenDesignSystem={() => {
                setPreviousView(view);
                setView('design-system');
              }}
              onOpenShortcuts={() => {
                setPreviousView(view);
                setView('shortcuts');
              }}
              onOpenLicenses={() => {
                setPreviousView(view);
                setView('licenses');
              }}
              user={user}
            />
          </div>
        }
      />

      <main className="main-content">
        {/* KeymapHelpDialog removed */}

        {effectiveView === 'create' && (
          <CreateView
            onCreated={async (type, name) => {
              await fetchData();
              const endpoint = type === 'sprite' ? 'sprites' : 'scenes';
              const res = await fetch(`${API_BASE}/${endpoint}`);
              const data = await res.json();
              const newItem = data.find(s => s.name === name);

              let finalItem = newItem;

              if (!finalItem) {
                console.warn(`Created item '${name}' not found in list immediately. Using optimistic local fallback.`);
                if (type === 'sprite') {
                  finalItem = {
                    name: name,
                    has_metadata: false,
                    has_original: true,
                    metadata: { behaviors: [] }
                  };
                } else {
                  finalItem = {
                    name: name,
                    config: { name: name, layers: [] },
                    used_sprites: [],
                    has_config: true,
                    has_original: true
                  };
                }
              }

              if (finalItem) {
                if (type === 'sprite') {
                  toast.success(`Sprite '${name}' created!`, {
                    description: "It is now available to add to your scenes."
                  });
                  setSelectedItem(null);
                  setView('list');
                } else {
                  // Route scene creation through sprite review step
                  setPendingSceneName(name);
                  setView('sprite-review');
                }
              }
            }}
          />
        )}

        {effectiveView === 'scene-selection' && (
          <SceneSelectionDialog
            scenes={scenes}
            onSelect={(scene) => {
              setSelectedItem(scene);
              setView('scene-detail');
            }}
            onCreate={() => setView('create')}
            onCancel={() => {
              // Return to previous view
              if (selectedItem) {
                setView('scene-detail');
              }
              // Stay on scene-selection if no selected item
            }}
          />
        )}

        {effectiveView === 'sprite-review' && pendingSceneName && (
          <SpriteReviewStep
            sceneName={pendingSceneName}
            onComplete={async (result) => {
              // User reviewed sprites and proceeded
              toast.success(`Scene ready with ${result.sprites?.length || 0} sprites`, {
                description: result.deletedCount > 0 ? `${result.deletedCount} sprite(s) removed` : undefined
              });
              await fetchData();
              const sceneData = scenes.find(s => s.name === pendingSceneName);
              if (sceneData) {
                setSelectedItem(sceneData);
              } else {
                // Fallback for optimistic update
                setSelectedItem({ name: pendingSceneName, config: { name: pendingSceneName, layers: [] }, has_config: true, has_original: true });
              }
              setPendingSceneName(null);
              setView('scene-detail');
            }}
            onSkip={async () => {
              // User skipped sprite detection
              await fetchData();
              const sceneData = scenes.find(s => s.name === pendingSceneName);
              if (sceneData) {
                setSelectedItem(sceneData);
              } else {
                setSelectedItem({ name: pendingSceneName, config: { name: pendingSceneName, layers: [] }, has_config: true, has_original: true });
              }
              setPendingSceneName(null);
              setView('scene-detail');
            }}
          />
        )}

        {effectiveView === 'scene-detail' && selectedItem && (
          <SceneDetailView
            asset={selectedItem}
            user={user}
            sprites={sprites}
            refresh={fetchData}
            onDelete={handleDeleteScene}
            isExpanded={isExpanded}
            toggleExpand={() => setIsExpanded(!isExpanded)}
            setContextualActions={setContextualActions}
            onOpenSprite={handleOpenSprite}
            updateAssetLocal={updateAssetLocal}
          />
        )}

        {effectiveView === 'configuration' && (
          <PromptsView user={user} />
        )}

        {effectiveView === 'design-system' && (
          <DesignSystemView onBack={() => {
            if (previousView) {
              setView(previousView);
              setPreviousView(null);
            } else {
              setView('scene-selection');
            }
          }} />
        )}

        {effectiveView === 'licenses' && (
          <LicensesView onBack={() => {
            if (previousView) {
              setView(previousView);
              setPreviousView(null);
            } else {
              setView('scene-selection');
            }
          }} />
        )}

        {effectiveView === 'shortcuts' && (
          <KeymapView onBack={() => {
            if (previousView) {
              setView(previousView);
              setPreviousView(null);
            } else {
              setView('scene-selection');
            }
          }} />
        )}

      </main>
      <Toaster theme="dark" position="bottom-right" />
    </div >
  );
}

export default App;
