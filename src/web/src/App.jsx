// ## @DOC
// # ### Papeterie Engine: Web Dashboard
// # This React application provides a "Director's Console" for the Paper Theatre.
// # Key features:
// # - **Scene View**: A live, interactive canvas for arranging 2D sprites.
// # - **Timeline Editor**: Frame-by-frame control over animation behaviors.
// # - **AI Prompt Console**: Direct interface with the Gemini compiler.
import React, { useState, useEffect, useCallback } from 'react';
import { SceneDetailView } from './features/library/components/SceneDetailView';
import { Icon } from './ui/typography/Icon';
import { Button } from './ui/layout/Button';
import { SettingsMenu } from './features/settings/components/SettingsMenu';
import { SceneSelectionDialog } from './features/library/components/SceneSelectionDialog';
import { TopBar } from './ui/layout/TopBar';
import { usePersistentState } from './hooks/usePersistentState';
import { toast, Toaster } from 'sonner';
import { LoginView } from './features/auth/components/LoginView';
import { PromptsView } from './features/settings/components/PromptsView';
import { CreateView } from './features/library/components/CreateView';
import { SpriteReviewStep } from './features/editor/components/SpriteReviewStep';
import { KeymapView } from './features/settings/components/KeymapView';
import { DesignSystemView } from './features/settings/components/DesignSystemView';
import { LicensesView } from './features/settings/components/LicensesView';
import { SelectionTile } from './features/editor/components/SelectionTile';
import { API_BASE, fetchWithTimeout } from './config';

window.API_BASE = API_BASE;

function App() {
  const [sprites, setSprites] = useState([]);
  const [scenes, setScenes] = useState([]);
  const [selectedItem, setSelectedItem] = usePersistentState('papeterie-selected-item', null);
  const [view, setView] = usePersistentState('papeterie-view', 'scene-selection');
  const [previousView, setPreviousView] = useState(null);
  const [isExpanded, setIsExpanded] = usePersistentState('papeterie-is-expanded', false);

  const [user, setUser] = usePersistentState('papeterie-user', null);
  const [pendingSceneName, setPendingSceneName] = useState(null);

  // Scene Toggling & State Persistence
  const [lastSceneName, setLastSceneName] = useState(null);
  const sceneStatesRef = React.useRef({});

  const saveSceneState = useCallback((name, state) => {
    if (name) sceneStatesRef.current[name] = state;
  }, []);

  const THEME_CONTRAST_DEFAULTS = {
    teal: 0.74,
    dark: 0.64,
    light: 0.50,
    stark: 0.64
  };

  const [theme, setThemeRaw] = usePersistentState('papeterie-theme', 'teal');
  const setTheme = useCallback((newTheme) => {
    setThemeRaw(newTheme === 'blue' ? 'teal' : newTheme);
  }, [setThemeRaw]);

  const [contrastOverrides, setContrastOverrides] = usePersistentState('papeterie-contrast-overrides', {});
  const activeTheme = theme === 'blue' ? 'teal' : (theme === 'contrast' ? 'stark' : theme);
  const contrast = contrastOverrides[activeTheme] ?? THEME_CONTRAST_DEFAULTS[activeTheme] ?? 0.60;

  const handleContrastChange = useCallback((value) => {
    setContrastOverrides(prev => ({ ...prev, [activeTheme]: value }));
  }, [activeTheme, setContrastOverrides]);

  const [fontSize, setFontSize] = usePersistentState('papeterie-font-size', 'medium');
  const [storageMode, setStorageMode] = useState('LOCAL');
  const [isInitializing, setIsInitializing] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [contextualActions, setContextualActions] = useState(null);

  const handleOpenSprite = useCallback((spriteName) => {
    const sprite = sprites.find(s => s.name === spriteName);
    if (sprite) console.log("Sprite open requested for", spriteName);
  }, [sprites]);

  const handleLogout = () => {
    setUser(null);
    // Note: We do NOT clear selectedItem here, to restore it upon next login (Item 1)
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.style.colorScheme = activeTheme === 'light' ? 'light' : 'dark';
    document.documentElement.style.setProperty('--contrast-factor', contrast);
  }, [activeTheme, contrast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [fontSize]);

  const fetchData = useCallback(async () => {
    // Only fetch if backend is available OR we are in local storage mode
    if (!backendAvailable && storageMode !== 'LOCAL') return;
    if (!user && storageMode !== 'LOCAL') return;

    try {
      const headers = user ? { 'Authorization': `Bearer ${user.access_token}` } : {};
      const [spriteRes, sceneRes] = await Promise.all([
        fetch(`${API_BASE}/sprites`, { headers }),
        fetch(`${API_BASE}/scenes`, { headers })
      ]);

      if (!spriteRes.ok || !sceneRes.ok) {
        throw new Error("Failed to fetch data");
      }

      const spriteData = await spriteRes.json();
      const sceneData = await sceneRes.json();

      spriteData.sort((a, b) => a.name.localeCompare(b.name));
      sceneData.sort((a, b) => a.name.localeCompare(b.name));

      setSprites(spriteData);
      setScenes(sceneData);

      // If something is selected, refresh it from the new list
      setSelectedItem(prevSelected => {
        if (!prevSelected) return prevSelected;
        const typeList = view === 'sprite-detail' ? spriteData : sceneData;
        const freshItem = typeList.find(i => i.name === prevSelected.name);
        return freshItem || prevSelected;
      });

    } catch (err) {
      console.error("[App:fetchData] Failed to fetch data:", err);
    }
  }, [user, storageMode, view, backendAvailable]);

  const handleDeleteScene = useCallback(() => {
    setSelectedItem(null);
    setLastSceneName(null);
    setView('scene-selection');
    fetchData();
  }, [setSelectedItem, setView, fetchData]);

  const handleSelectScene = useCallback((scene) => {
    // Item 3: Toggle Logic
    if (selectedItem && selectedItem.name === scene.name) {
      // If selecting the CURRENT scene, toggle to LAST scene if available
      if (lastSceneName && lastSceneName !== scene.name) {
        const lastScene = scenes.find(s => s.name === lastSceneName);
        if (lastScene) {
          setLastSceneName(selectedItem.name); // Current becomes last
          setSelectedItem(lastScene);
          setView('scene-detail');
          return;
        }
      }
    } else {
      // New scene selection
      if (selectedItem && scenes.some(s => s.name === selectedItem.name)) {
        setLastSceneName(selectedItem.name);
      }
    }
    setSelectedItem(scene);
    setView('scene-detail');
  }, [selectedItem, lastSceneName, scenes, setSelectedItem, setView]);

  const updateAssetLocal = useCallback((type, assetName, newConfig, details = null) => {
    let detailStr = '';
    if (details) {
      const parts = [];
      if (details.x !== undefined) parts.push(`x:${details.x}`);
      if (details.y !== undefined) parts.push(`y:${details.y}`);
      if (details.t !== undefined) parts.push(`t:${details.t}`);
      if (details.rotation !== undefined) parts.push(`rot:${details.rotation}`);
      if (details.scale !== undefined) parts.push(`scale:${details.scale}`);
      if (details.layer) parts.push(`layer:${details.layer}`);
      if (details.action) parts.push(`action:${details.action}`);
      if (parts.length > 0) detailStr = ` | ${parts.join(', ')}`;
    }
    console.log(`[App] updateAssetLocal: ${type}, ${assetName}${detailStr}`);
    if (type === 'sprite') {
      setSprites(prev => prev.map(s => s.name === assetName ? { ...s, metadata: newConfig } : s));
      if (selectedItem?.name === assetName && view === 'sprite-detail') {
        setSelectedItem(prev => ({ ...prev, metadata: newConfig }));
      }
    } else {
      setScenes(prev => prev.map(s => s.name === assetName ? { ...s, config: newConfig } : s));
      if (selectedItem?.name === assetName && view === 'scene-detail') {
        console.log(`[App] Updating selectedItem config for ${assetName}${detailStr}`);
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
      } catch {
        setBackendAvailable(false);
        setStorageMode('LOCAL');
      } finally {
        setIsInitializing(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!isInitializing) fetchData();
  }, [isInitializing, user, fetchData]);

  if (isInitializing) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-base">
        <div className="animate-spin text-primary">
          <Icon name="generate" size={48} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onLogin={(userData) => setUser(userData)} storageMode={storageMode} />;
  }

  const effectiveView = (view === 'scene-detail' || view === 'sprite-detail') && !selectedItem
    ? 'scene-selection'
    : view;

  const appTitle = (effectiveView === 'scene-detail' || effectiveView === 'sprite-detail') && selectedItem ? selectedItem.name : "Papeterie";

  return (
    <div className="app-container flex flex-col h-screen overflow-hidden bg-bg-base text-text-main">
      <TopBar
        title={appTitle}
        rightContent={
          <div className="flex items-center gap-3">
            {contextualActions?.play && (
              <div className="flex items-center gap-3">
                {contextualActions.play}
                <div className="w-px h-5 bg-border" />
              </div>
            )}

            <div className="flex items-center gap-1">
              {contextualActions?.search}
              <Button
                variant="icon"
                onClick={() => setView('scene-selection')}
                title="Create/Open a Scene"
                icon="scene"
              />
              {contextualActions?.right}
            </div>

            <div className="w-px h-5 bg-border mx-1" />

            <SettingsMenu
              theme={activeTheme}
              onThemeChange={setTheme}
              fontSize={fontSize}
              onFontSizeChange={setFontSize}
              contrast={contrast}
              onContrastChange={handleContrastChange}
              onResetAll={() => {
                setContrastOverrides({});
                setFontSize('medium');
                localStorage.clear();
                window.location.reload();
              }}
              onLogout={handleLogout}
              onOpenDesignSystem={() => { setPreviousView(view); setView('design-system'); }}
              onOpenShortcuts={() => { setPreviousView(view); setView('shortcuts'); }}
              onOpenLicenses={() => { setPreviousView(view); setView('licenses'); }}
              user={user}
            />
          </div>
        }
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        {effectiveView === 'create' && (
          <CreateView
            onCreated={async (type, name) => {
              await fetchData();
              if (type === 'sprite') {
                toast.success(`Sprite '${name}' created!`);
                setView('scene-selection');
              } else {
                setPendingSceneName(name);
                setView('sprite-review');
              }
            }}
          />
        )}

        {effectiveView === 'scene-selection' && (
          <SceneSelectionDialog
            scenes={scenes}
            onSelect={handleSelectScene}
            onCreate={() => setView('create')}
            onCancel={selectedItem ? () => setView('scene-detail') : undefined}
          />
        )}

        {effectiveView === 'sprite-review' && pendingSceneName && (
          <SpriteReviewStep
            sceneName={pendingSceneName}
            onComplete={async (_result) => {
              await fetchData();
              const sceneData = scenes.find(s => s.name === pendingSceneName);
              setSelectedItem(sceneData || { name: pendingSceneName, config: { name: pendingSceneName, layers: [] } });
              setPendingSceneName(null);
              setView('scene-detail');
            }}
            onSkip={async () => {
              await fetchData();
              const sceneData = scenes.find(s => s.name === pendingSceneName);
              setSelectedItem(sceneData || { name: pendingSceneName, config: { name: pendingSceneName, layers: [] } });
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
            initialState={sceneStatesRef.current[selectedItem.name]}
            saveSceneState={saveSceneState}
          />
        )}

        {effectiveView === 'design-system' && (
          <DesignSystemView onBack={() => { setView(previousView || 'scene-selection'); setPreviousView(null); }} />
        )}

        {effectiveView === 'licenses' && (
          <LicensesView onBack={() => { setView(previousView || 'scene-selection'); setPreviousView(null); }} />
        )}

        {effectiveView === 'shortcuts' && (
          <KeymapView onBack={() => { setView(previousView || 'scene-selection'); setPreviousView(null); }} />
        )}
      </main>
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}

export default App;
