import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Undo2,
  Redo2,
  Download,
  FileUp,
  Grid,
  Columns,
  Maximize2,
  Plus,
  BookOpen,
  ChevronRight,
  Tv,
  LogOut,
  Share2,
  Cloud,
  CloudCheck,
  CloudUpload,
  Eye,
} from 'lucide-react';
import { ViewMode, NotebookData, SectionData, PageData } from '../types';
import { GoogleUser } from '../contexts/AuthContext';

interface HeaderBarProps {
  notebook: NotebookData | undefined;
  section: SectionData | undefined;
  page: PageData | undefined;
  viewMode?: ViewMode;
  onSetViewMode?: (mode: ViewMode) => void;
  zoomScale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onToggleSidebar: () => void;
  onOpenImportPdfModal: () => void;
  onOpenPageManager: () => void;
  onOpenExportModal: () => void;
  onOpenShareModal?: () => void;
  onToggleReadMode?: () => void;
  totalPages?: number;
  currentPageIndex?: number;
  onSeekPage?: (pageNumber: number) => void;
  user?: GoogleUser | null;
  onLogout?: () => void;
  driveSyncStatus?: 'idle' | 'saving' | 'saved' | 'error';
  onSaveToDrive?: () => void;
  isReadOnly?: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  notebook,
  section,
  page,
  zoomScale,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onToggleSidebar,
  onOpenImportPdfModal,
  onOpenPageManager,
  onOpenExportModal,
  onOpenShareModal,
  onToggleReadMode,
  totalPages,
  currentPageIndex,
  user,
  onLogout,
  driveSyncStatus = 'idle',
  onSaveToDrive,
  isReadOnly,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-13 bg-purple-900 dark:bg-slate-950 text-white px-3 flex items-center justify-between border-b border-purple-800 dark:border-slate-800 select-none shadow-md">
      {/* Left: Sidebar Toggle & Breadcrumbs */}
      <div className="flex items-center space-x-2 truncate">
        <button
          onClick={onToggleSidebar}
          className="p-1.5 hover:bg-purple-800 dark:hover:bg-slate-800 rounded-lg text-purple-200 transition-colors"
          title="Toggle Navigation Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center space-x-1.5 text-xs font-medium text-purple-200 dark:text-slate-300 truncate">
          <span className="font-bold text-white flex items-center space-x-1">
            <BookOpen className="w-3.5 h-3.5 text-purple-300" />
            <span className="truncate">{notebook?.title || 'OneNote Studio'}</span>
          </span>
          {section && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
              <span className="truncate">{section.title}</span>
            </>
          )}
          {page && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
              <span className="text-purple-300 dark:text-purple-400 font-semibold truncate">
                {page.title}
              </span>
            </>
          )}
          {totalPages && totalPages > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full bg-purple-950/80 border border-purple-700 text-purple-200 text-[11px] font-mono font-bold">
              {currentPageIndex || 1} / {totalPages}
            </span>
          )}
        </div>
      </div>

      {/* Middle: Undo/Redo + Zoom Controls */}
      <div className="flex items-center space-x-2">
        {/* Undo / Redo */}
        <div className="flex items-center bg-purple-950/60 dark:bg-slate-900 border border-purple-800/80 dark:border-slate-800 rounded-lg p-0.5">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1 hover:bg-purple-800 dark:hover:bg-slate-800 disabled:opacity-30 rounded text-purple-100 transition-colors"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1 hover:bg-purple-800 dark:hover:bg-slate-800 disabled:opacity-30 rounded text-purple-100 transition-colors"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 bg-purple-950/60 dark:bg-slate-900 border border-purple-800/80 dark:border-slate-800 rounded-lg px-2 py-0.5 text-xs">
          <button
            onClick={onZoomOut}
            className="p-1 hover:bg-purple-800 rounded text-purple-200"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onZoomReset}
            className="font-mono text-[11px] px-1 hover:text-purple-300 font-bold"
            title="Reset Zoom 100%"
          >
            {Math.round(zoomScale * 100)}%
          </button>
          <button
            onClick={onZoomIn}
            className="p-1 hover:bg-purple-800 rounded text-purple-200"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right: Quick Action Buttons */}
      <div className="flex items-center space-x-1.5">
        {/* Read / Projector Mode Button */}
        {onToggleReadMode && (
          <button
            onClick={onToggleReadMode}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
            title="Read / Projector Mode (Hide and lock toolbars for projector presentation)"
          >
            <Tv className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            <span>Read Mode</span>
          </button>
        )}

        {/* Inserter / Organizer Button */}
        <button
          onClick={onOpenPageManager}
          className="flex items-center space-x-1 px-2.5 py-1.5 bg-purple-800/80 hover:bg-purple-700 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg text-xs font-semibold text-white transition-all shadow-xs"
          title="Insert Pages between existing ones"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Insert Page</span>
        </button>

        {/* PDF Import */}
        <button
          onClick={onOpenImportPdfModal}
          className="flex items-center space-x-1 px-2.5 py-1.5 bg-purple-700 hover:bg-purple-600 rounded-lg text-xs font-semibold text-white transition-all shadow-xs"
          title="Put / Import PDF"
        >
          <FileUp className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Import PDF</span>
        </button>

        {/* Share Notebook Button */}
        {onOpenShareModal && (
          <button
            onClick={onOpenShareModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-xs"
            title="Share Notebook (Generate view-only link)"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        )}

        {/* Google Drive Colab-style Save Button */}
        {!(user?.isGuest || user?.id === 'usr_guest' || user?.credential === 'guest_token') && onSaveToDrive && (
          <button
            onClick={onSaveToDrive}
            disabled={driveSyncStatus === 'saving'}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
              driveSyncStatus === 'saving'
                ? 'bg-blue-800 text-blue-200 cursor-wait'
                : driveSyncStatus === 'saved'
                ? 'bg-blue-600/90 hover:bg-blue-500 text-white'
                : driveSyncStatus === 'error'
                ? 'bg-red-800 text-white hover:bg-red-700'
                : 'bg-blue-700 hover:bg-blue-600 text-white'
            }`}
            title="Save Notebook into Google Drive account (Colab-style)"
          >
            {driveSyncStatus === 'saving' ? (
              <>
                <CloudUpload className="w-3.5 h-3.5 animate-bounce" />
                <span className="hidden sm:inline">Syncing...</span>
              </>
            ) : driveSyncStatus === 'saved' ? (
              <>
                <CloudCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Saved to Drive</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Save to Drive</span>
              </>
            )}
          </button>
        )}

        {/* Download / Export */}
        <button
          onClick={onOpenExportModal}
          className="flex items-center space-x-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-xs"
          title="Download / Export to Local Storage"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Download</span>
        </button>

        {user && onLogout && (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center space-x-2 pl-1 pr-2 py-1 rounded-full hover:bg-purple-800 dark:hover:bg-slate-800 transition-colors"
              title={user.email}
            >
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  className="w-7 h-7 rounded-full border border-purple-600/50 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-purple-600 flex items-center justify-center text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="hidden sm:inline text-xs font-medium text-purple-100 max-w-[100px] truncate">
                {user.givenName || user.name.split(" ")[0]}
              </span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-3">
                    {user.picture ? (
                      <img
                        src={user.picture}
                        alt={user.name}
                        className="w-10 h-10 rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-sm font-bold text-white">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
