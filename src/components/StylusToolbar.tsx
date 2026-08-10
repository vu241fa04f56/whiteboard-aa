import React, { useState } from 'react';
import {
  Pen,
  Highlighter,
  Eraser,
  Shapes,
  Type,
  Hand,
  Lasso,
  ChevronDown,
  Palette,
  Minus,
  Sparkles,
  Grid,
  FileText,
  Square,
  Circle,
  ArrowRight,
  Maximize2,
  Trash2,
  Check,
  ShieldCheck,
  Zap,
  Image,
  PaintBucket,
  Table as TableIcon,
  Tv,
  MoreHorizontal,
  SlidersHorizontal,
} from 'lucide-react';
import { ToolSettings, ToolType, ShapeType, EraserType, PaperTemplate, QuickPreset } from '../types';

interface StylusToolbarProps {
  settings: ToolSettings;
  onUpdateSettings: (newSettings: Partial<ToolSettings>) => void;
  onClearPageAnnotations: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onInsertTable?: (rows: number, cols: number) => void;
  onInsertImage?: (dataUrl: string) => void;
  onToggleReadMode?: () => void;
}

const PEN_COLORS = [
  '#000000', // Black
  '#1E40AF', // Royal Blue
  '#DC2626', // Red
  '#15803D', // Forest Green
  '#6D28D9', // Purple
  '#D97706', // Amber/Gold
  '#475569', // Slate
  '#FFFFFF', // White
];

const HIGHLIGHTER_COLORS = [
  '#FDE047', // Yellow
  '#86EFAC', // Neon Green
  '#93C5FD', // Light Blue
  '#F472B6', // Pink
  '#C084FC', // Violet
  '#FDBA74', // Peach
];

const FILL_COLORS = [
  'transparent', // No fill
  '#FFFFFF', // White
  '#FEF08A', // Soft Yellow
  '#BAE6FD', // Soft Blue
  '#BBF7D0', // Soft Green
  '#FBCFE8', // Soft Pink
  '#E9D5FF', // Soft Purple
  '#F1F5F9', // Light Gray
  '#FED7AA', // Peach
  '#334155', // Charcoal
  '#000000', // Black
];

const STROKE_WIDTHS = [1, 2, 3, 5, 8, 12, 18, 24];

export const StylusToolbar: React.FC<StylusToolbarProps> = ({
  settings,
  onUpdateSettings,
  onClearPageAnnotations,
  undo,
  redo,
  canUndo,
  canRedo,
  onInsertTable,
  onInsertImage,
  onToggleReadMode,
}) => {
  const [activeMenu, setActiveMenu] = useState<'color' | 'width' | 'shape' | 'fill' | 'paper' | null>(null);
  const [showAllTools, setShowAllTools] = useState(false);

  // Pen focused mode is active when Pen/Drawing tool is selected unless user clicked "Show All Tools"
  const isPenFocusedMode = (settings.activeTool === 'pen' || settings.activeTool === 'eraser' || settings.activeTool === 'highlighter') && !showAllTools;

  const [showTableModal, setShowTableModal] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Quick pen presets
  const penPresets: QuickPreset[] = [
    { id: 'p1', tool: 'pen', color: '#000000', width: 2, label: 'Fine Black' },
    { id: 'p2', tool: 'pen', color: '#1E40AF', width: 3, label: 'Medium Blue' },
    { id: 'p3', tool: 'pen', color: '#DC2626', width: 3, label: 'Red Note' },
    { id: 'h1', tool: 'highlighter', color: '#FDE047', width: 20, label: 'Yellow High' },
    { id: 'h2', tool: 'highlighter', color: '#86EFAC', width: 20, label: 'Green High' },
  ];

  const handleToolSelect = (tool: ToolType) => {
    onUpdateSettings({ activeTool: tool });
    setActiveMenu(null);
    if (tool === 'pen') {
      setShowAllTools(false);
    }
  };

  const handlePresetSelect = (preset: QuickPreset) => {
    if (preset.tool === 'pen') {
      onUpdateSettings({
        activeTool: 'pen',
        penColor: preset.color,
        penWidth: preset.width,
      });
    } else {
      onUpdateSettings({
        activeTool: 'highlighter',
        highlighterColor: preset.color,
        highlighterWidth: preset.width,
      });
    }
  };

  const activeColor =
    settings.activeTool === 'highlighter' ? settings.highlighterColor : settings.penColor;
  const activeWidth =
    settings.activeTool === 'highlighter' ? settings.highlighterWidth : settings.penWidth;

  return (
    <div className="relative z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 select-none">
      {/* Left: Tools Selection */}
      <div className="flex items-center space-x-1 overflow-x-auto py-0.5 scrollbar-none">
        {/* Pen Tool */}
        <button
          id="btn-tool-pen"
          onClick={() => handleToolSelect('pen')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            settings.activeTool === 'pen'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Freehand Pen Stylus (Key: P)"
        >
          <Pen className="w-4 h-4" />
          <span>Pen</span>
          {settings.activeTool === 'pen' && (
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/50"
              style={{ backgroundColor: settings.penColor }}
            />
          )}
        </button>

        {/* Highlighter Tool */}
        <button
          id="btn-tool-highlighter"
          onClick={() => handleToolSelect('highlighter')}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            settings.activeTool === 'highlighter'
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Highlighter (Key: H)"
        >
          <Highlighter className="w-4 h-4" />
          <span>Highlighter</span>
          {settings.activeTool === 'highlighter' && (
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/20"
              style={{ backgroundColor: settings.highlighterColor }}
            />
          )}
        </button>

        {/* Eraser Tool */}
        <div className="relative flex items-center">
          <button
            id="btn-tool-eraser"
            onClick={() => handleToolSelect('eraser')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              settings.activeTool === 'eraser'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Eraser (Key: E)"
          >
            <Eraser className="w-4 h-4" />
            <span>Eraser</span>
            <span className="text-[10px] opacity-75 capitalize">({settings.eraserType})</span>
          </button>
        </div>

        {/* Extended Tools (Hidden when Pen tool focus mode is active) */}
        {!isPenFocusedMode && (
          <>
            {/* Shape Tool */}
            <button
              id="btn-tool-shapes"
              onClick={() => {
                handleToolSelect('shape');
                setActiveMenu(activeMenu === 'shape' ? null : 'shape');
              }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.activeTool === 'shape'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Shapes (Key: S)"
            >
              <Shapes className="w-4 h-4" />
              <span>Shapes</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {/* Fill Color Bucket Tool */}
            <button
              id="btn-tool-fill"
              onClick={() => {
                handleToolSelect('fill');
                setActiveMenu(activeMenu === 'fill' ? null : 'fill');
              }}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.activeTool === 'fill'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Fill Color in Closed Figures (Key: F)"
            >
              <PaintBucket className="w-4 h-4" />
              <span>Fill</span>
              <span
                className="w-3 h-3 rounded-full border border-black/30 shadow-2xs"
                style={{
                  backgroundColor:
                    settings.shapeFillColor && settings.shapeFillColor !== 'transparent'
                      ? settings.shapeFillColor
                      : '#FEF08A',
                }}
              />
            </button>

            {/* Text Tool */}
            <button
              id="btn-tool-text"
              onClick={() => handleToolSelect('text')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.activeTool === 'text'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Text Note Box (Key: T)"
            >
              <Type className="w-4 h-4" />
              <span>Text</span>
            </button>

            {/* Image Tool */}
            <label
              id="btn-tool-image"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all"
              title="Paste / Insert Image on Page"
            >
              <Image className="w-4 h-4 text-purple-500" />
              <span className="hidden sm:inline">Image</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onInsertImage) {
                    const reader = new FileReader();
                    reader.onload = (evt) => {
                      if (evt.target?.result) {
                        onInsertImage(evt.target.result as string);
                      }
                    };
                    reader.readAsDataURL(file);
                  }
                  e.target.value = '';
                }}
              />
            </label>

            {/* Pan / Hand Tool */}
            <button
              id="btn-tool-pan"
              onClick={() => handleToolSelect('pan')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                settings.activeTool === 'pan'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Hand / Pan Page (Key: Z)"
            >
              <Hand className="w-4 h-4" />
              <span>Pan</span>
            </button>

            {/* Read / Projector Mode Button */}
            {onToggleReadMode && (
              <button
                onClick={onToggleReadMode}
                className="flex items-center space-x-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
                title="Read / Projector Mode (Lock and hide toolbars for reading)"
              >
                <Tv className="w-4 h-4 text-amber-300" />
                <span className="hidden md:inline">Read Mode</span>
              </button>
            )}
          </>
        )}

        {/* Toggle Button between Focused Pen Mode & All Tools */}
        <button
          onClick={() => setShowAllTools((prev) => !prev)}
          className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={isPenFocusedMode ? 'Show All Tools (Shapes, Text, Image, Pan)' : 'Switch to Focused Pen Mode'}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isPenFocusedMode ? 'More Tools' : 'Pen Only'}</span>
        </button>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Quick Stylus Pen Presets */}
        <div className="hidden sm:flex items-center space-x-1">
          {penPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetSelect(preset)}
              className="w-7 h-7 rounded-full border border-slate-300 dark:border-slate-700 flex items-center justify-center hover:scale-110 transition-transform relative group"
              style={{ backgroundColor: preset.color }}
              title={preset.label}
            >
              {preset.tool === 'highlighter' && (
                <Highlighter className="w-3.5 h-3.5 text-black/70" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Middle: Color & Stroke Settings */}
      <div className="flex items-center space-x-2">
        {/* Color Palette Selector */}
        {(settings.activeTool === 'pen' ||
          settings.activeTool === 'highlighter' ||
          settings.activeTool === 'shape' ||
          settings.activeTool === 'text') && (
          <div className="relative">
            <button
              id="btn-color-picker"
              onClick={() => setActiveMenu(activeMenu === 'color' ? null : 'color')}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
            >
              <div
                className="w-4 h-4 rounded-full border border-black/20"
                style={{ backgroundColor: activeColor }}
              />
              <span className="hidden sm:inline text-slate-700 dark:text-slate-300 uppercase text-[11px] font-mono">
                {activeColor}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {/* Color Popover */}
            {activeMenu === 'color' && (
              <div className="absolute top-full left-0 mt-1 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-56 z-50">
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  {settings.activeTool === 'highlighter' ? 'Highlighter Colors' : 'Pen / Text Color'}
                </div>
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {(settings.activeTool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS).map(
                    (color) => (
                      <button
                        key={color}
                        onClick={() => {
                          if (settings.activeTool === 'highlighter') {
                            onUpdateSettings({ highlighterColor: color });
                          } else {
                            onUpdateSettings({ penColor: color });
                          }
                          setActiveMenu(null);
                        }}
                        className={`w-9 h-9 rounded-full border-2 transition-transform ${
                          activeColor === color
                            ? 'border-purple-600 scale-110 shadow-xs'
                            : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    )
                  )}
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Custom Hex</span>
                  <input
                    type="color"
                    value={activeColor}
                    onChange={(e) => {
                      if (settings.activeTool === 'highlighter') {
                        onUpdateSettings({ highlighterColor: e.target.value });
                      } else {
                        onUpdateSettings({ penColor: e.target.value });
                      }
                    }}
                    className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0 bg-transparent"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Thickness / Width Selector */}
        {(settings.activeTool === 'pen' ||
          settings.activeTool === 'highlighter' ||
          settings.activeTool === 'shape') && (
          <div className="flex items-center space-x-1.5">
            <div className="relative">
              <button
                id="btn-width-picker"
                onClick={() => setActiveMenu(activeMenu === 'width' ? null : 'width')}
                className="flex items-center space-x-2 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium bg-white dark:bg-slate-900 shadow-xs"
                title={`${
                  settings.activeTool === 'highlighter'
                    ? 'Highlighter'
                    : settings.activeTool === 'shape'
                    ? 'Shape'
                    : 'Pen'
                } Thickness`}
              >
                <div className="flex items-center justify-center w-5 h-5 bg-slate-100 dark:bg-slate-800 rounded-md">
                  <div
                    className={`rounded-full ${
                      settings.activeTool === 'highlighter'
                        ? 'bg-amber-400 opacity-80'
                        : 'bg-purple-600 dark:bg-purple-400'
                    }`}
                    style={{
                      width: Math.min(18, Math.max(3, activeWidth / (settings.activeTool === 'highlighter' ? 3 : 1))),
                      height: Math.min(18, Math.max(3, activeWidth / (settings.activeTool === 'highlighter' ? 3 : 1))),
                    }}
                  />
                </div>
                <span className="text-slate-800 dark:text-slate-200 text-xs font-bold font-mono">
                  {activeWidth}px
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Width Popover */}
              {activeMenu === 'width' && (
                <div className="absolute top-full left-0 mt-2 p-3.5 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-64 z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {settings.activeTool === 'highlighter'
                        ? 'Highlighter Thickness'
                        : settings.activeTool === 'shape'
                        ? 'Shape Outline'
                        : 'Pen Thickness'}
                    </span>
                    <span className="text-xs font-mono font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800">
                      {activeWidth} px
                    </span>
                  </div>

                  {/* Visual Preview Box */}
                  <div className="flex items-center justify-center h-14 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 mb-3 overflow-hidden">
                    <div
                      className="rounded-full transition-all"
                      style={{
                        width: `${Math.min(48, Math.max(2, activeWidth))}px`,
                        height: `${Math.min(48, Math.max(2, activeWidth))}px`,
                        backgroundColor: activeColor,
                        opacity: settings.activeTool === 'highlighter' ? 0.5 : 1.0,
                      }}
                    />
                  </div>

                  {/* Range Slider */}
                  <div className="mb-3 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>
                        {settings.activeTool === 'highlighter' ? '4px' : '0.5px'}
                      </span>
                      <span>
                        {settings.activeTool === 'highlighter' ? '100px' : '30px'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={settings.activeTool === 'highlighter' ? 4 : 0.5}
                      max={settings.activeTool === 'highlighter' ? 100 : 30}
                      step={settings.activeTool === 'highlighter' ? 1 : 0.5}
                      value={activeWidth}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (settings.activeTool === 'highlighter') {
                          onUpdateSettings({ highlighterWidth: val });
                        } else if (settings.activeTool === 'shape') {
                          onUpdateSettings({ shapeWidth: val, penWidth: val });
                        } else {
                          onUpdateSettings({ penWidth: val });
                        }
                      }}
                      className="w-full accent-purple-600 dark:accent-purple-400 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                    />
                  </div>

                  {/* Preset Quick Chips */}
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Quick Presets
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(settings.activeTool === 'highlighter'
                      ? [8, 15, 25, 35, 50, 70, 85, 100]
                      : [1, 2, 3, 5, 8, 12, 18, 25]
                    ).map((w) => (
                      <button
                        key={w}
                        onClick={() => {
                          if (settings.activeTool === 'highlighter') {
                            onUpdateSettings({ highlighterWidth: w });
                          } else if (settings.activeTool === 'shape') {
                            onUpdateSettings({ shapeWidth: w, penWidth: w });
                          } else {
                            onUpdateSettings({ penWidth: w });
                          }
                          setActiveMenu(null);
                        }}
                        className={`h-7 rounded-lg flex items-center justify-center border text-xs font-mono transition-all ${
                          activeWidth === w
                            ? 'border-purple-600 bg-purple-600 text-white font-bold shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {w}px
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Inline Thickness Buttons on Toolbar */}
            <div className="hidden md:flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-md border border-slate-200 dark:border-slate-700">
              {(settings.activeTool === 'highlighter'
                ? [12, 25, 45]
                : [1, 2, 5]
              ).map((w) => (
                <button
                  key={w}
                  onClick={() => {
                    if (settings.activeTool === 'highlighter') {
                      onUpdateSettings({ highlighterWidth: w });
                    } else if (settings.activeTool === 'shape') {
                      onUpdateSettings({ shapeWidth: w, penWidth: w });
                    } else {
                      onUpdateSettings({ penWidth: w });
                    }
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all ${
                    activeWidth === w
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={`Quick set ${w}px`}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Paper Style Selector */}
        <div className="relative">
          <button
            id="btn-paper-template"
            onClick={() => setActiveMenu(activeMenu === 'paper' ? null : 'paper')}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-300"
            title="Paper Pattern Template"
          >
            <Grid className="w-3.5 h-3.5 text-purple-600" />
            <span className="hidden md:inline capitalize">{settings.paperTemplate}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {activeMenu === 'paper' && (
            <div className="absolute top-full right-0 mt-1 p-2.5 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-56 z-50">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 px-1">
                Paper Background
              </div>
              {(['blank', 'ruled', 'grid', 'dotted', 'music'] as PaperTemplate[]).map(
                (template) => (
                  <button
                    key={template}
                    onClick={() => {
                      onUpdateSettings({ paperTemplate: template });
                      setActiveMenu(null);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs capitalize flex items-center justify-between ${
                      settings.paperTemplate === template
                        ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-600 font-semibold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span>{template}</span>
                    {settings.paperTemplate === template && <Check className="w-3.5 h-3.5" />}
                  </button>
                )
              )}

              {/* User Controls for Darkness / Opacity */}
              <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-3 px-1">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Line & Grid Darkness</span>
                    <span className="font-mono text-purple-600">{settings.lineDarkness ?? 40}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={settings.lineDarkness ?? 40}
                    onChange={(e) => onUpdateSettings({ lineDarkness: Number(e.target.value) })}
                    className="w-full accent-purple-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    <span>Paper Tone</span>
                    <span className="font-mono text-purple-600">
                      {(settings.paperDarkness ?? 0) >= 50 ? 'Dark Canvas' : 'Light Paper'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={10}
                    value={settings.paperDarkness ?? 0}
                    onChange={(e) => onUpdateSettings({ paperDarkness: Number(e.target.value) })}
                    className="w-full accent-purple-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Eraser Mode Toggle */}
        {settings.activeTool === 'eraser' && (
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => onUpdateSettings({ eraserType: 'stroke' })}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-all ${
                settings.eraserType === 'stroke'
                  ? 'bg-white dark:bg-slate-700 shadow-xs text-slate-900 dark:text-slate-100 font-bold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Stroke
            </button>
            <button
              onClick={() => onUpdateSettings({ eraserType: 'precision' })}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-all ${
                settings.eraserType === 'precision'
                  ? 'bg-white dark:bg-slate-700 shadow-xs text-slate-900 dark:text-slate-100 font-bold'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Area
            </button>
          </div>
        )}

        {/* Shapes Menu */}
        {activeMenu === 'shape' && (
          <div className="absolute top-full left-24 mt-1 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-64 z-50">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">Select Shape</div>
            <div className="grid grid-cols-4 gap-1 mb-3">
              {[
                { type: 'line', label: 'Line', icon: Minus },
                { type: 'arrow', label: 'Arrow', icon: ArrowRight },
                { type: 'rectangle', label: 'Rect', icon: Square },
                { type: 'circle', label: 'Circle', icon: Circle },
                { type: 'triangle', label: 'Triangle', icon: Shapes },
                { type: 'star', label: 'Star', icon: Sparkles },
                { type: 'axis', label: 'Axis', icon: Maximize2 },
                { type: 'table', label: 'Table', icon: TableIcon },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    onClick={() => {
                      if (item.type === 'table') {
                        setShowTableModal(true);
                        setActiveMenu(null);
                      } else {
                        onUpdateSettings({ shapeType: item.type as ShapeType });
                      }
                    }}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg border text-[11px] ${
                      settings.shapeType === item.type
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600 font-bold'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-0.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Shape Fill Color Selection */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-700">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Shape Fill Color</span>
                <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400">
                  {settings.shapeFillColor === 'transparent' || !settings.shapeFillColor
                    ? 'No Fill'
                    : settings.shapeFillColor}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5 mb-2">
                {FILL_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => onUpdateSettings({ shapeFillColor: c })}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform ${
                      settings.shapeFillColor === c
                        ? 'border-purple-600 scale-110 shadow-xs ring-2 ring-purple-400'
                        : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c === 'transparent' ? '#FFFFFF' : c }}
                    title={c === 'transparent' ? 'No Fill (Transparent)' : c}
                  >
                    {c === 'transparent' && (
                      <span className="text-[10px] font-bold text-red-500">/</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">Dashed Outline</span>
              <input
                type="checkbox"
                checked={settings.shapeIsDashed}
                onChange={(e) => onUpdateSettings({ shapeIsDashed: e.target.checked })}
                className="w-4 h-4 text-purple-600 rounded"
              />
            </div>
            <div className="mt-2 text-[10px] text-slate-400 italic text-center">
              💡 Tip: Double-click any shape to type text inside it!
            </div>
          </div>
        )}

        {/* Fill Bucket Menu */}
        {activeMenu === 'fill' && (
          <div className="absolute top-full left-48 mt-1 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-60 z-50">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center space-x-1.5">
              <PaintBucket className="w-4 h-4 text-amber-500" />
              <span>Fill Bucket Color</span>
            </div>
            <div className="text-[11px] text-slate-400 mb-2.5">
              Tap any closed shape (rectangle, circle, triangle, star) on the canvas to fill it!
            </div>

            <div className="grid grid-cols-6 gap-1.5 mb-3">
              {FILL_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    onUpdateSettings({ shapeFillColor: c });
                    setActiveMenu(null);
                  }}
                  className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform ${
                    settings.shapeFillColor === c
                      ? 'border-amber-600 scale-110 shadow-xs ring-2 ring-amber-400'
                      : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c === 'transparent' ? '#FFFFFF' : c }}
                  title={c === 'transparent' ? 'Clear Fill (Transparent)' : c}
                >
                  {c === 'transparent' && (
                    <span className="text-[10px] font-bold text-red-500">/</span>
                  )}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">Custom Fill Hex</span>
              <input
                type="color"
                value={
                  settings.shapeFillColor && settings.shapeFillColor !== 'transparent'
                    ? settings.shapeFillColor
                    : '#FEF08A'
                }
                onChange={(e) => onUpdateSettings({ shapeFillColor: e.target.value })}
                className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0 bg-transparent"
              />
            </div>
          </div>
        )}
      </div>

      {/* Right: Palm Rejection & Actions */}
      <div className="flex items-center space-x-1.5">
        {/* Palm Rejection Toggle */}
        <button
          onClick={() => onUpdateSettings({ palmRejection: !settings.palmRejection })}
          className={`hidden lg:flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
            settings.palmRejection
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
          }`}
          title="Palm Rejection: Ignore touch when drawing with Stylus/Pen"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Palm Guard {settings.palmRejection ? 'ON' : 'OFF'}</span>
        </button>

        {/* Clear Annotations */}
        <button
          onClick={onClearPageAnnotations}
          className="p-1.5 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Clear Annotations on this Page"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Insert Table Dimensions Modal */}
      {showTableModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-xs shadow-2xl text-white">
            <div className="flex items-center space-x-2 mb-4 text-purple-400 font-bold text-base">
              <TableIcon className="w-5 h-5" />
              <span>Insert Table Dimensions</span>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Number of Rows
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableRows}
                  onChange={(e) => setTableRows(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-hidden focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Number of Columns
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableCols}
                  onChange={(e) => setTableCols(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-hidden focus:border-purple-500 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 mt-6">
              <button
                onClick={() => setShowTableModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onInsertTable) {
                    onInsertTable(tableRows, tableCols);
                  }
                  setShowTableModal(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-lg"
              >
                Insert Table
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
