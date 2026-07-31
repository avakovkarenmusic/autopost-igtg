import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Grid,
  List,
  Search,
  Filter,
  Trash2,
  RefreshCw,
  Upload,
  CheckCircle2,
  Clock,
  ImageIcon,
  Sparkles,
  X,
  Send,
  CalendarClock,
  AlertCircle,
  FolderOpen,
  Loader2,
  Maximize2,
  CheckSquare,
  Square,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { AppConfig, LogEntry } from "../types";

export interface FileItem {
  id: string;
  name: string;
  size?: number;
  mimeType?: string;
}

interface FileManagerProps {
  files: FileItem[];
  logs: LogEntry[];
  config: AppConfig;
  selectedFile: FileItem | null;
  setSelectedFile: (file: FileItem | null) => void;
  handleDeleteFile: (fileName: string) => Promise<void>;
  handleClearFiles: () => Promise<void>;
  handleResetPublishStatus: (fileName: string) => Promise<void>;
  handleResetAllPublishStatus: () => Promise<void>;
  processFiles: (files: FileList) => Promise<void>;
  handlePostNow: () => Promise<void>;
  handleScheduleAll: (targetTime: string) => Promise<void>;
  isUploading?: boolean;
  isLoadingFiles?: boolean;
  handleTestConnection?: () => Promise<void>;
  fetchState?: () => Promise<void>;
  defaultExpanded?: boolean;
}

export default function FileManager({
  files,
  logs,
  config,
  selectedFile,
  setSelectedFile,
  handleDeleteFile,
  handleClearFiles,
  handleResetPublishStatus,
  handleResetAllPublishStatus,
  processFiles,
  handlePostNow,
  handleScheduleAll,
  isUploading = false,
  isLoadingFiles = false,
  handleTestConnection,
  fetchState,
  defaultExpanded = false
}: FileManagerProps) {
  const isCloud = config.provider && config.provider !== "local";
  // Collapsible state (hidden by default per user request)
  const [isOpen, setIsOpen] = useState(defaultExpanded);

  // Local states
  const [viewMode, setViewMode] = useState<"grid" | "list">(isCloud ? "list" : "grid");
  const [loadThumbnails, setLoadThumbnails] = useState<boolean>(!isCloud);

  useEffect(() => {
    const cloud = config.provider && config.provider !== "local";
    if (cloud) {
      setViewMode("list");
      setLoadThumbnails(false);
    } else {
      setViewMode("grid");
      setLoadThumbnails(true);
    }
  }, [config.provider]);
  const [filterStatus, setFilterStatus] = useState<"all" | "unpublished" | "published" | "scheduled">("all");
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [previewModalFile, setPreviewModalFile] = useState<FileItem | null>(null);
  const [modalCaption, setModalCaption] = useState("");
  const [isGeneratingModalCaption, setIsGeneratingModalCaption] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isDeletingBatch, setIsDeletingBatch] = useState(false);
  const [isResettingBatch, setIsResettingBatch] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Helper to determine file status
  const getFileStatusInfo = (fileName: string) => {
    const matchingLog = logs.find(l => 
      (l.fileName === fileName || decodeURIComponent(l.fileName) === fileName) &&
      (l.status === "success" || l.status === "scheduled" || l.status === "sent_for_approval")
    );

    if (!matchingLog) {
      return { status: "unpublished", label: "Еще не опубликован", color: "neutral", log: null };
    }

    if (matchingLog.status === "scheduled") {
      const scheduledTime = matchingLog.scheduledFor 
        ? new Date(matchingLog.scheduledFor).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
        : "В очереди";
      return { status: "scheduled", label: `Запланирован (${scheduledTime})`, color: "amber", log: matchingLog };
    }

    if (matchingLog.status === "sent_for_approval") {
      return { status: "scheduled", label: "На согласовании", color: "purple", log: matchingLog };
    }

    return { status: "published", label: "Опубликован", color: "emerald", log: matchingLog };
  };

  // Calculated Stats
  const stats = useMemo(() => {
    let total = files.length;
    let published = 0;
    let scheduled = 0;
    let unpublished = 0;

    files.forEach(f => {
      const info = getFileStatusInfo(f.name);
      if (info.status === "published") published++;
      else if (info.status === "scheduled") scheduled++;
      else unpublished++;
    });

    return { total, published, scheduled, unpublished };
  }, [files, logs]);

  // Filtered files list
  const filteredFiles = useMemo(() => {
    return files.filter(f => {
      const info = getFileStatusInfo(f.name);
      if (filterStatus === "all") return true;
      if (filterStatus === "unpublished" && info.status === "unpublished") return true;
      if (filterStatus === "published" && info.status === "published") return true;
      if (filterStatus === "scheduled" && info.status === "scheduled") return true;

      return false;
    });
  }, [files, filterStatus, logs]);

  // Image source URL for thumbnail preview
  const getThumbnailUrl = (file: FileItem) => {
    return `/api/public-image?provider=${config.provider}&fileName=${encodeURIComponent(file.name)}&fileId=${file.id || ""}`;
  };

  // Checkbox Selection Logic
  const handleToggleSelect = (name: string) => {
    setSelectedNames(prev => 
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    );
  };

  const handleSelectAll = () => {
    if (selectedNames.length === filteredFiles.length) {
      setSelectedNames([]);
    } else {
      setSelectedNames(filteredFiles.map(f => f.name));
    }
  };

  // Batch Operations
  const handleBatchDelete = async () => {
    if (selectedNames.length === 0) return;

    setIsDeletingBatch(true);
    setActionNotice(null);
    try {
      const res = await fetch("/api/files/delete-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileNames: selectedNames })
      });
      if (res.ok) {
        setActionNotice({ type: "success", text: `Успешно удалено файлов: ${selectedNames.length}` });
        setSelectedNames([]);
        if (fetchState) await fetchState();
        if (handleTestConnection) await handleTestConnection();
      } else {
        const data = await res.json();
        setActionNotice({ type: "error", text: data.error || "Ошибка удаления файлов" });
      }
    } catch (e: any) {
      setActionNotice({ type: "error", text: e.message || String(e) });
    } finally {
      setIsDeletingBatch(false);
    }
  };

  const handleBatchResetStatus = async () => {
    if (selectedNames.length === 0) return;

    setIsResettingBatch(true);
    setActionNotice(null);
    try {
      const res = await fetch("/api/history/delete-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileNames: selectedNames })
      });
      if (res.ok) {
        setActionNotice({ type: "success", text: `Статусы сброшены для ${selectedNames.length} файлов. Они снова стали 'новыми'.` });
        setSelectedNames([]);
        if (fetchState) await fetchState();
        if (handleTestConnection) await handleTestConnection();
      } else {
        const data = await res.json();
        setActionNotice({ type: "error", text: data.error || "Ошибка сброса статусов" });
      }
    } catch (e: any) {
      setActionNotice({ type: "error", text: e.message || String(e) });
    } finally {
      setIsResettingBatch(false);
    }
  };

  // Drag & drop upload handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  // Generate Gemini caption in modal
  const handleGenerateModalCaption = async (file: FileItem) => {
    setIsGeneratingModalCaption(true);
    setModalCaption("");
    try {
      const res = await fetch("/api/generate-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          fileName: file.name,
          fileId: file.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setModalCaption(data.caption);
      } else {
        setModalCaption(`Ошибка: ${data.error || "Не удалось сгенерировать описание."}`);
      }
    } catch (e: any) {
      setModalCaption(`Ошибка сети: ${e.message || String(e)}`);
    } finally {
      setIsGeneratingModalCaption(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-neutral-200/80 p-5 space-y-4 shadow-2xs">
      
      {/* Top Collapsible Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
        <div>
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-neutral-800" />
            <h2 className="text-base font-bold text-neutral-900 tracking-tight">
              Шаг 2: Файловый Менеджер
            </h2>
            <span className="text-xs font-bold text-neutral-700 bg-neutral-100 px-2.5 py-1 rounded-lg font-mono border border-neutral-200">
              Файлов: {files.length}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isOpen 
              ? "Управляйте картинками, переключайте режимы сетка/список, сбрасывайте статусы и удаляйте ненужные файлы."
              : "По умолчанию свернут. Нажмите кнопку справа, чтобы открыть список файлов с поиском и управлением."}
          </p>
        </div>

        {/* Global Expand/Collapse Button */}
        <div className="flex items-center gap-2 shrink-0">
          {handleTestConnection && (
            <button
              type="button"
              onClick={() => handleTestConnection()}
              className="px-2.5 py-1.5 text-xs font-bold bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-neutral-200"
              title="Обновить список файлов из источника"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Обновить</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(prev => !prev)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
              isOpen
                ? "bg-neutral-900 text-white hover:bg-neutral-800"
                : "bg-neutral-100 text-neutral-800 hover:bg-neutral-200/80 border border-neutral-200"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{isOpen ? "Свернуть менеджер" : "📂 Развернуть Файловый Менеджер"}</span>
            {isOpen ? <ChevronUp className="w-4 h-4 ml-0.5" /> : <ChevronDown className="w-4 h-4 ml-0.5" />}
          </button>
        </div>
      </div>

      {/* Compact Quick Strip when collapsed */}
      {!isOpen && files.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto py-1.5 px-1 scrollbar-none">
          <span className="text-[10px] font-bold text-neutral-400 uppercase font-mono shrink-0 mr-1">Быстрый выбор:</span>
          {files.slice(0, 10).map((file) => {
            const statusInfo = getFileStatusInfo(file.name);
            const isSelected = selectedFile?.name === file.name;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedFile(file)}
                className={`relative w-9 h-9 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer ${
                  isSelected 
                    ? "border-neutral-900 bg-neutral-100 shadow-xs" 
                    : "border-neutral-200 hover:border-neutral-400 opacity-80 hover:opacity-100"
                }`}
                title={file.name}
              >
                {loadThumbnails ? (
                  <img
                    src={getThumbnailUrl(file)}
                    alt={file.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-neutral-100 text-neutral-400">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                )}
                {statusInfo.status === "published" && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border border-white rounded-full"></span>
                )}
              </button>
            );
          })}
          {files.length > 10 && (
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="text-[10px] font-bold text-neutral-500 hover:text-neutral-900 bg-neutral-100 px-2 py-2 rounded-lg border border-neutral-200 shrink-0 font-mono"
            >
              +{files.length - 10} еще...
            </button>
          )}
        </div>
      )}

      {/* Expanded Full Manager Workspace */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 pt-1"
          >
            {/* View Switcher & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-50 p-2.5 rounded-lg border border-neutral-200/80">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-neutral-700 font-mono">Вид:</span>
                <div className="flex rounded-md border border-neutral-200 p-0.5 bg-white">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode("grid");
                      if (isCloud && !loadThumbnails) setLoadThumbnails(true);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      viewMode === "grid"
                        ? "bg-neutral-900 text-white shadow-2xs"
                        : "text-neutral-500 hover:text-neutral-800"
                    }`}
                    title="Миниатюры (плитка)"
                  >
                    <Grid className="w-3 h-3" />
                    <span>Плитка</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      viewMode === "list"
                        ? "bg-neutral-900 text-white shadow-2xs"
                        : "text-neutral-500 hover:text-neutral-800"
                    }`}
                    title="Компактный список"
                  >
                    <List className="w-3 h-3" />
                    <span>Список</span>
                  </button>
                </div>

                {isCloud && !loadThumbnails && (
                  <button
                    type="button"
                    onClick={() => setLoadThumbnails(true)}
                    className="px-2.5 py-1 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-md shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                    title="Загрузить миниатюры из облака"
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>Миниатюры</span>
                  </button>
                )}
              </div>

              {/* Filter Dropdown & Select All */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-white border border-neutral-200 rounded-md px-2 py-1 text-xs font-medium text-neutral-700">
                  <Filter className="w-3 h-3 text-neutral-400" />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="bg-transparent focus:outline-none text-xs font-semibold cursor-pointer"
                  >
                    <option value="all">Все ({files.length})</option>
                    <option value="unpublished">⚪ Неопубл. ({stats.unpublished})</option>
                    <option value="published">🟢 Опубл. ({stats.published})</option>
                    <option value="scheduled">🟡 Запланир. ({stats.scheduled})</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-2 py-1 bg-white border border-neutral-200 hover:bg-neutral-100 text-neutral-700 font-bold text-xs rounded-md flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                  title="Выделить все"
                >
                  {selectedNames.length > 0 && selectedNames.length === filteredFiles.length ? (
                    <CheckSquare className="w-3 h-3 text-neutral-900" />
                  ) : (
                    <Square className="w-3 h-3 text-neutral-400" />
                  )}
                  <span>Все</span>
                </button>
              </div>
            </div>

            {/* Loading Indicator */}
            {isLoadingFiles && (
              <div className="flex items-center gap-2.5 p-3 bg-amber-50 text-amber-900 border border-amber-200/80 rounded-xl text-xs font-semibold animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                <span>Загрузка и синхронизация списка файлов из источника...</span>
              </div>
            )}

            {/* Cloud Load Thumbnails Banner */}
            {isCloud && !loadThumbnails && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-neutral-100 rounded-xl border border-neutral-200 text-xs">
                <div className="flex items-center gap-2 text-neutral-700">
                  <ImageIcon className="w-4 h-4 text-neutral-500 shrink-0" />
                  <span>Список файлов показан без миниатюр для экономии трафика.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLoadThumbnails(true)}
                  className="px-3 py-1 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-lg transition-colors cursor-pointer shrink-0 shadow-xs text-xs"
                >
                  Загрузить миниатюры
                </button>
              </div>
            )}

      {/* System Notices */}
      {actionNotice && (
        <motion.div
          initial={{ opacity: 0, y: -2 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg border flex items-start gap-2 text-xs ${
            actionNotice.type === "success" 
              ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {actionNotice.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="font-medium">{actionNotice.text}</div>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="ml-auto text-neutral-400 hover:text-neutral-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {/* Пакетные действия с файлами (Плавающее облачко) */}
      <AnimatePresence>
        {selectedNames.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-2xl"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-900/95 text-white p-4 rounded-2xl border border-neutral-700/80 shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-2.5 text-xs font-bold text-amber-400">
                <CheckCircle2 className="w-4 h-4 shrink-0 animate-pulse" />
                <span>Выбрано элементов: {selectedNames.length}</span>
              </div>
              
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleBatchResetStatus}
                  disabled={isResettingBatch}
                  className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-neutral-100 font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-neutral-700/60 shadow-xs"
                >
                  {isResettingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  <span>Сбросить статус</span>
                </button>

                <button
                  type="button"
                  onClick={handleBatchDelete}
                  disabled={isDeletingBatch}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  {isDeletingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  <span>Удалить ({selectedNames.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNames([])}
                  className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-bold transition-colors cursor-pointer border border-neutral-700"
                >
                  Отмена
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Files Display */}
      {filteredFiles.length === 0 ? (
        <div className="text-center py-16 bg-neutral-50/50 rounded-xl border border-neutral-200/50 space-y-2">
          <ImageIcon className="w-10 h-10 text-neutral-300 mx-auto" />
          <p className="text-sm font-bold text-neutral-600">Файлы не найдены</p>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto">
            {files.length === 0 
              ? "Загрузите фото через форму выше или нажмите 'Обновить' для проверки облака." 
              : "Нет файлов, соответствующих текущим параметрам поиска и фильтрации."}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        /* GRID VIEW WITH REAL THUMBNAILS */
        <div className="max-h-[500px] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredFiles.map((file) => {
            const statusInfo = getFileStatusInfo(file.name);
            const isSelectedForBatch = selectedNames.includes(file.name);
            const isCurrentSelected = selectedFile?.name === file.name;

            return (
              <div
                key={file.id}
                className={`group relative rounded-xl border overflow-hidden bg-white transition-all flex flex-col ${
                  isCurrentSelected
                    ? "border-neutral-900 shadow-sm bg-neutral-50/50"
                    : isSelectedForBatch
                    ? "border-amber-400 bg-amber-50/30 ring-1 ring-amber-300"
                    : "border-neutral-200/90 hover:border-neutral-300 hover:shadow-xs"
                }`}
              >
                {/* Thumbnail Header Area - Clicking anywhere toggles selection */}
                <div 
                  onClick={() => handleToggleSelect(file.name)}
                  className="relative aspect-square bg-neutral-100 overflow-hidden flex items-center justify-center cursor-pointer"
                >
                  
                  {/* Real Image Thumbnail */}
                  {loadThumbnails && (
                    <img
                      src={getThumbnailUrl(file)}
                      alt={file.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}

                  {/* Fallback Icon */}
                  <div className="absolute inset-0 flex items-center justify-center text-neutral-300 pointer-events-none -z-0">
                    <ImageIcon className="w-8 h-8 opacity-40" />
                  </div>

                  {/* Checkbox Overlay (Top-Left corner) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSelect(file.name);
                    }}
                    className="absolute top-2 left-2 z-30 p-1.5 bg-white/95 hover:bg-white backdrop-blur-xs rounded-md shadow-sm border border-neutral-200 cursor-pointer transition-transform hover:scale-105"
                    title="Выбрать файл"
                  >
                    {isSelectedForBatch ? (
                      <CheckSquare className="w-4 h-4 text-amber-600 font-bold" />
                    ) : (
                      <Square className="w-4 h-4 text-neutral-400" />
                    )}
                  </button>

                  {/* Status Badge */}
                  <div className="absolute top-2 right-2 z-10 pointer-events-none">
                    {statusInfo.status === "published" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/90 text-white backdrop-blur-xs shadow-2xs">
                        <CheckCircle2 className="w-3 h-3" /> Опубликован
                      </span>
                    )}
                    {statusInfo.status === "scheduled" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/90 text-white backdrop-blur-xs shadow-2xs">
                        <Clock className="w-3 h-3" /> Запланирован
                      </span>
                    )}
                    {statusInfo.status === "unpublished" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-900/80 text-white backdrop-blur-xs shadow-2xs">
                        🆕 Готов
                      </span>
                    )}
                  </div>

                  {/* Hover Overlay with Quick Actions (No Checkbox here) */}
                  <div className="absolute inset-0 bg-neutral-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2 z-20">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(file);
                        setPreviewModalFile(file);
                        handleGenerateModalCaption(file);
                      }}
                      className="p-2 bg-white text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors shadow-sm cursor-pointer"
                      title="Предпросмотр с ИИ"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>

                    {statusInfo.status === "published" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetPublishStatus(file.name);
                        }}
                        className="p-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors shadow-sm cursor-pointer"
                        title="Сбросить статус (сделать новым)"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFile(file.name);
                      }}
                      className="p-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors shadow-sm cursor-pointer"
                      title="Удалить файл"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Card Text & Footer */}
                <div 
                  onClick={() => setSelectedFile(file)}
                  className="p-2.5 flex-1 flex flex-col justify-between cursor-pointer hover:bg-neutral-50/80 transition-colors"
                >
                  <p 
                    className="text-xs font-mono font-bold text-neutral-800 truncate"
                    title={file.name}
                  >
                    {file.name}
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-1 flex items-center justify-between">
                    <span>{statusInfo.label}</span>
                    {isCurrentSelected && (
                      <span className="text-[10px] font-bold text-neutral-950 underline">Выбран</span>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      ) : (
        /* LIST / TABLE VIEW */
        <div className="overflow-x-auto max-h-[460px] overflow-y-auto border border-neutral-200 rounded-xl shadow-2xs">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-neutral-50 sticky top-0 z-10 shadow-2xs">
              <tr>
                <th className="p-3 text-left w-10">
                  <button type="button" onClick={handleSelectAll} className="cursor-pointer">
                    {selectedNames.length > 0 && selectedNames.length === filteredFiles.length ? (
                      <CheckSquare className="w-4 h-4 text-neutral-900" />
                    ) : (
                      <Square className="w-4 h-4 text-neutral-400" />
                    )}
                  </button>
                </th>
                <th className="p-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Миниатюра</th>
                <th className="p-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Имя файла</th>
                <th className="p-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Статус</th>
                <th className="p-3 text-right text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {filteredFiles.map((file) => {
                const statusInfo = getFileStatusInfo(file.name);
                const isSelectedForBatch = selectedNames.includes(file.name);
                const isCurrentSelected = selectedFile?.name === file.name;

                return (
                  <tr
                    key={file.id}
                    className={`hover:bg-neutral-50/80 transition-colors ${
                      isCurrentSelected ? "bg-neutral-100/60 font-semibold" : ""
                    }`}
                  >
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleToggleSelect(file.name)}
                        className="cursor-pointer"
                      >
                        {isSelectedForBatch ? (
                          <CheckSquare className="w-4 h-4 text-amber-600" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-400" />
                        )}
                      </button>
                    </td>

                    <td className="p-3">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200 shrink-0 flex items-center justify-center">
                        {loadThumbnails ? (
                          <img
                            src={getThumbnailUrl(file)}
                            alt={file.name}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-neutral-400" />
                        )}
                      </div>
                    </td>

                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => setSelectedFile(file)}
                        className="text-left font-mono text-neutral-900 hover:underline cursor-pointer truncate max-w-xs block"
                      >
                        {file.name}
                      </button>
                    </td>

                    <td className="p-3">
                      {statusInfo.status === "published" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Опубликован
                        </span>
                      )}
                      {statusInfo.status === "scheduled" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" /> {statusInfo.label}
                        </span>
                      )}
                      {statusInfo.status === "unpublished" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-full border border-neutral-200">
                          ⚪ В очереди
                        </span>
                      )}
                    </td>

                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(file);
                            setPreviewModalFile(file);
                            handleGenerateModalCaption(file);
                          }}
                          className="p-1.5 text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                          title="Открыть карточку предпросмотра"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>

                        {statusInfo.status === "published" && (
                          <button
                            type="button"
                            onClick={() => handleResetPublishStatus(file.name)}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors cursor-pointer"
                            title="Сбросить статус"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteFile(file.name)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="Удалить файл"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* LIGHTBOX PREVIEW MODAL */}
      <AnimatePresence>
        {previewModalFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setPreviewModalFile(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200"
            >
              {/* Modal Header */}
              <div className="p-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-neutral-600" />
                  <span className="font-mono text-xs font-bold text-neutral-900 truncate max-w-md">
                    {previewModalFile.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewModalFile(null)}
                  className="p-1 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-200/60 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                {/* Modal Image Box */}
                <div className="rounded-xl overflow-hidden bg-neutral-950 flex items-center justify-center max-h-96 border border-neutral-200">
                  <img
                    src={getThumbnailUrl(previewModalFile)}
                    alt={previewModalFile.name}
                    className="max-h-96 w-auto object-contain"
                  />
                </div>

                {/* Gemini Text Generator */}
                <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-700 flex items-center gap-1.5 font-mono">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      <span>Генерация описания Gemini</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGenerateModalCaption(previewModalFile)}
                      disabled={isGeneratingModalCaption}
                      className="px-2.5 py-1 text-xs font-bold bg-white border border-neutral-200 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer flex items-center gap-1"
                    >
                      {isGeneratingModalCaption ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      <span>Сгенерировать заново</span>
                    </button>
                  </div>

                  <div className="bg-white p-3 rounded-lg border border-neutral-200 text-xs text-neutral-800 min-h-[80px] leading-relaxed whitespace-pre-wrap">
                    {modalCaption || (
                      <span className="text-neutral-400 italic">Генерация ответа...</span>
                    )}
                  </div>
                </div>

                {/* Quick Action buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(previewModalFile);
                      setPreviewModalFile(null);
                      handlePostNow();
                    }}
                    className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Опубликовать этот файл прямо сейчас</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteFile(previewModalFile.name);
                      setPreviewModalFile(null);
                    }}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Удалить этот файл</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
