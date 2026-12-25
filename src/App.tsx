import React, { useState } from 'react';
import {
  Box,
  Camera,
  Compass,
  Eye,
  EyeOff,
  Grid,
  Layers,
  RotateCcw,
  Sliders,
  Target,
} from 'lucide-react';
import { CameraPreset } from './components/SceneShell';
import { SurfacesMode } from './modes/SurfacesMode';
import { OptimizationMode } from './modes/OptimizationMode';
import { DoubleIntegralsMode } from './modes/DoubleIntegralsMode';
import { JacobianMode } from './modes/JacobianMode';
import { TripleIntegralsMode } from './modes/TripleIntegralsMode';
import { CustomGrapherMode } from './modes/CustomGrapherMode';

type StudioTab =
  | 'surfaces'
  | 'optimization'
  | 'double'
  | 'jacobian'
  | 'triple'
  | 'custom';

const TABS: { id: StudioTab; label: string; weeks: string; icon: React.ReactNode }[] = [
  { id: 'surfaces', label: 'Surfaces & Traces', weeks: 'W1–3', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'optimization', label: 'Lagrange & Extrema', weeks: 'W4', icon: <Target className="w-3.5 h-3.5" /> },
  { id: 'double', label: 'Double Integrals', weeks: 'W5', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'jacobian', label: 'Jacobian Warper', weeks: 'W6', icon: <Grid className="w-3.5 h-3.5" /> },
  { id: 'triple', label: 'Triple Integrals', weeks: 'W7', icon: <Box className="w-3.5 h-3.5" /> },
  { id: 'custom', label: 'Custom Grapher & Intersections', weeks: 'Lab', icon: <Sliders className="w-3.5 h-3.5" /> },
];

const CAMERA_BUTTONS: { id: CameraPreset; label: string }[] = [
  { id: 'iso', label: 'Iso 3D' },
  { id: 'top', label: 'Top (xy)' },
  { id: 'front', label: 'Front (xz)' },
  { id: 'side', label: 'Side (yz)' },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<StudioTab>('surfaces');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetTick, setPresetTick] = useState<number>(0);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);

  const triggerCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTick((t) => t + 1);
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-hidden">
      {/* Top Studio Navigation Bar */}
      {!presentationMode && (
        <header className="h-13 shrink-0 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 py-2 flex items-center justify-between gap-3 z-30">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              ∫³
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight text-slate-900">
                Calc3 Studio
              </div>
              <div className="text-[10px] font-medium text-slate-500">
                NTU MATH4008 Visualizer
              </div>
            </div>
          </div>

          {/* 5 Core Interactive Mode Tabs */}
          <nav className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl overflow-x-auto">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1 rounded ${
                      active ? 'bg-slate-100 text-slate-700' : 'text-slate-400'
                    }`}
                  >
                    {tab.weeks}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Camera Presets & Presentation Mode */}
          <div className="flex items-center gap-2 shrink-0">
            {activeTab !== 'jacobian' && (
              <div className="hidden xl:flex items-center gap-1 bg-slate-100/90 p-1 rounded-lg">
                <Camera className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
                {CAMERA_BUTTONS.map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => triggerCamera(btn.id)}
                    className="px-2 py-1 rounded-md text-[11px] font-medium text-slate-700 hover:bg-white hover:text-slate-900 hover:shadow-sm transition-all"
                  >
                    {btn.label}
                  </button>
                ))}
                <button
                  onClick={() => triggerCamera('reset')}
                  title="Reset View"
                  className="p-1 rounded-md text-slate-600 hover:bg-white hover:text-slate-900 transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              onClick={() => setPresentationMode(true)}
              title="Presentation / Screenshot Mode (Hide sidebars)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Present</span>
            </button>
          </div>
        </header>
      )}

      {/* Main Interactive Viewport */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        {/* Compact Floating Camera Bar for smaller screens when not in presentation mode */}
        {!presentationMode && activeTab !== 'jacobian' && (
          <div className="xl:hidden studio-panel absolute top-3 right-3 z-20 rounded-xl p-1 flex items-center gap-1">
            {CAMERA_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                onClick={() => triggerCamera(btn.id)}
                className="px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-700 hover:bg-white transition-all"
              >
                {btn.label}
              </button>
            ))}
            <button
              onClick={() => triggerCamera('reset')}
              title="Reset View"
              className="p-1 rounded-lg text-slate-600 hover:bg-white transition-all"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Exit Presentation Mode Pill */}
        {presentationMode && (
          <button
            onClick={() => setPresentationMode(false)}
            className="studio-panel absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 hover:bg-white transition-all"
          >
            <Eye className="w-3.5 h-3.5" />
            Exit Presentation Mode
          </button>
        )}

        {activeTab === 'surfaces' && (
          <SurfacesMode
            cameraPreset={cameraPreset}
            presetTick={presetTick}
            presentationMode={presentationMode}
          />
        )}
        {activeTab === 'optimization' && (
          <OptimizationMode
            cameraPreset={cameraPreset}
            presetTick={presetTick}
            presentationMode={presentationMode}
          />
        )}
        {activeTab === 'double' && (
          <DoubleIntegralsMode
            cameraPreset={cameraPreset}
            presetTick={presetTick}
            presentationMode={presentationMode}
          />
        )}
        {activeTab === 'jacobian' && (
          <JacobianMode presentationMode={presentationMode} />
        )}
        {activeTab === 'triple' && (
          <TripleIntegralsMode
            cameraPreset={cameraPreset}
            presetTick={presetTick}
            presentationMode={presentationMode}
          />
        )}
        {activeTab === 'custom' && (
          <CustomGrapherMode
            cameraPreset={cameraPreset}
            presetTick={presetTick}
            presentationMode={presentationMode}
          />
        )}
      </main>
    </div>
  );
};

export default App;
