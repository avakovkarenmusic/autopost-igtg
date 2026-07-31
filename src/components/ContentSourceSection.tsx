import React from "react";
import { 
  Folder, 
  FileCode, 
  Cloud, 
  Database, 
  Sparkles, 
  RefreshCw, 
  Upload, 
  CheckCircle2, 
  Trash2,
  Image as ImageIcon
} from "lucide-react";
import { AppConfig, ContentSourceType, StorageProvider } from "../types";

interface ContentSourceSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  files: { id: string; name: string }[];
  isLoadingFiles: boolean;
  onRefreshFiles: () => void;
  dragActive: boolean;
  setDragActive: (active: boolean) => void;
  processFiles: (files: FileList) => void;
  handleResetPublishHistory: () => void;
  handleClearFiles: () => void;
}

export default function ContentSourceSection({
  config,
  handleConfigChange,
  files,
  isLoadingFiles,
  onRefreshFiles,
  dragActive,
  setDragActive,
  processFiles,
  handleResetPublishHistory,
  handleClearFiles
}: ContentSourceSectionProps) {

  const handleSourceSelect = (source: ContentSourceType) => {
    handleConfigChange("contentSource", source);
    // Align legacy provider string for backward compatibility
    if (source === "google") handleConfigChange("provider", "google");
    else if (source === "yandex") handleConfigChange("provider", "yandex");
    else if (source === "direct_url") handleConfigChange("provider", "direct_url");
    else handleConfigChange("provider", "local");
  };

  const currentSource: ContentSourceType = config.contentSource || (config.provider as ContentSourceType) || "local";

  return (
    <div className="space-y-4">
      {/* Block Header with Refresh Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Folder className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              2. Источник контента
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Откуда брать медиафайлы для публикаций?
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefreshFiles}
          disabled={isLoadingFiles}
          className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-neutral-200"
          title="Обновить список медиафайлов"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-neutral-600 ${isLoadingFiles ? "animate-spin" : ""}`} />
          <span>{isLoadingFiles ? "Сканирование..." : "Обновить список"}</span>
        </button>
      </div>

      {/* Content Source Selection Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {/* Upload Files (Single or Multi) */}
        <button
          type="button"
          onClick={() => handleSourceSelect("single")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "single"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Upload className={`w-4 h-4 ${currentSource === "single" ? "text-amber-400" : "text-amber-500"}`} />
            {currentSource === "single" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Загрузить файлы</span>
        </button>

        {/* Local Folder / Folder Upload */}
        <button
          type="button"
          onClick={() => handleSourceSelect("local")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "local"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Folder className={`w-4 h-4 ${currentSource === "local" ? "text-blue-400" : "text-blue-500"}`} />
            {currentSource === "local" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Загрузить папку</span>
        </button>

        {/* Google Drive */}
        <button
          type="button"
          onClick={() => handleSourceSelect("google")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "google"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Cloud className={`w-4 h-4 ${currentSource === "google" ? "text-emerald-400" : "text-emerald-500"}`} />
            {currentSource === "google" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Google Drive</span>
        </button>

        {/* Yandex Cloud */}
        <button
          type="button"
          onClick={() => handleSourceSelect("yandex")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "yandex"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Database className={`w-4 h-4 ${currentSource === "yandex" ? "text-amber-400" : "text-amber-500"}`} />
            {currentSource === "yandex" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Яндекс Диск</span>
        </button>

        {/* AI Generation */}
        <button
          type="button"
          onClick={() => handleSourceSelect("ai_gen")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "ai_gen"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Sparkles className={`w-4 h-4 ${currentSource === "ai_gen" ? "text-purple-400" : "text-purple-500"}`} />
            {currentSource === "ai_gen" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Генерация ИИ</span>
        </button>

        {/* Direct URL */}
        <button
          type="button"
          onClick={() => handleSourceSelect("direct_url")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            currentSource === "direct_url"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <ImageIcon className={`w-4 h-4 ${currentSource === "direct_url" ? "text-sky-400" : "text-sky-500"}`} />
            {currentSource === "direct_url" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <span className="text-xs font-bold leading-snug">Прямая ссылка</span>
        </button>
      </div>

      {/* Dynamic Detailed Source Configurations */}
      <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xl space-y-3">
        {currentSource === "local" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                dragActive 
                  ? "border-neutral-900 bg-neutral-100/90 scale-[0.99]" 
                  : "border-neutral-200 hover:border-neutral-300 bg-white"
              }`}
            >
              <input
                type="file"
                id="source-folder-upload"
                {...({ webkitdirectory: "", directory: "" } as any)}
                multiple
                className="hidden"
                onChange={(e) => e.target.files && processFiles(e.target.files)}
              />
              <label htmlFor="source-folder-upload" className="cursor-pointer block space-y-1.5">
                <div className="mx-auto w-9 h-9 rounded-full bg-neutral-50 border border-neutral-200 flex items-center justify-center shadow-2xs">
                  <Folder className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <span className="text-xs font-bold text-neutral-800 block">Нажмите для выбора папки с ПК</span>
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Все изображения из выбранной папки загрузятся сразу</span>
                </div>
              </label>
            </div>

            {files.length > 0 && (
              <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-neutral-200">
                <span className="text-xs font-medium text-neutral-700">Загружено из папки: <b>{files.length} файлов</b></span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetPublishHistory}
                    className="text-[10px] font-bold text-neutral-600 hover:text-neutral-900 bg-neutral-50 border border-neutral-200 px-2 py-1 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Сбросить статусы
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFiles}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-neutral-50 border border-rose-200 px-2 py-1 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Очистить
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentSource === "single" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files) processFiles(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                dragActive 
                  ? "border-amber-500 bg-amber-50/50 scale-[0.99]" 
                  : "border-neutral-200 hover:border-neutral-300 bg-white"
              }`}
            >
              <input
                type="file"
                id="source-files-upload-multi"
                multiple
                accept="image/*,.svg"
                className="hidden"
                onChange={(e) => e.target.files && processFiles(e.target.files)}
              />
              <label htmlFor="source-files-upload-multi" className="cursor-pointer block space-y-1.5">
                <div className="mx-auto w-9 h-9 rounded-full bg-neutral-50 border border-neutral-200 flex items-center justify-center shadow-2xs">
                  <Upload className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <span className="text-xs font-bold text-neutral-800 block">Загрузить файлы (выберите один или несколько сразу)</span>
                  <span className="text-[10px] text-neutral-400 block mt-0.5">Удерживайте Ctrl / Cmd или Shift для выбора сразу нескольких файлов</span>
                </div>
              </label>
            </div>

            {files.length > 0 && (
              <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-neutral-200">
                <span className="text-xs font-medium text-neutral-700">Загружено файлов: <b>{files.length} шт.</b></span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearFiles}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-neutral-50 border border-rose-200 px-2 py-1 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Очистить список
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentSource === "google" && (
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-emerald-900 uppercase tracking-wider mb-1 font-mono">
                Сервисный аккаунт Google Drive (JSON-ключ)
              </label>
              <input
                type="text"
                placeholder='{ "type": "service_account", ... }'
                value={config.googleServiceAccount || ""}
                onChange={(e) => handleConfigChange("googleServiceAccount", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 text-xs focus:border-emerald-500 focus:outline-none bg-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-emerald-900 uppercase tracking-wider mb-1 font-mono">
                ID Папки Google Drive
              </label>
              <input
                type="text"
                placeholder="1aBcDeFgHiJkLmNo..."
                value={config.googleFolderId || ""}
                onChange={(e) => handleConfigChange("googleFolderId", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 text-xs focus:border-emerald-500 focus:outline-none bg-white font-mono"
              />
            </div>
          </div>
        )}

        {currentSource === "yandex" && (
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-amber-900 uppercase tracking-wider mb-1 font-mono">
                Яндекс.OAuth Токен доступа
              </label>
              <input
                type="password"
                placeholder="y0_AgAAAA..."
                value={config.yandexToken || ""}
                onChange={(e) => handleConfigChange("yandexToken", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-amber-200 text-xs focus:border-amber-500 focus:outline-none bg-white font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-amber-900 uppercase tracking-wider mb-1 font-mono">
                Путь к папке на Яндекс.Диске
              </label>
              <input
                type="text"
                placeholder="/КартинкиДляПостов"
                value={config.yandexPath || ""}
                onChange={(e) => handleConfigChange("yandexPath", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-amber-200 text-xs focus:border-amber-500 focus:outline-none bg-white font-mono"
              />
            </div>
          </div>
        )}

        {currentSource === "ai_gen" && (
          <div className="p-3 bg-purple-50/60 border border-purple-200 rounded-lg text-xs text-purple-900 space-y-3">
            <span className="font-bold block">✨ Автоматическая генерация ИИ картинок</span>
            <div>
              <label className="block text-[10px] font-bold text-purple-900 uppercase tracking-wider mb-1 font-mono">
                Промт для генерации
              </label>
              <input
                type="text"
                placeholder="Опишите, что должно быть на картинке..."
                value={config.aiPrompt || ""}
                onChange={(e) => handleConfigChange("aiPrompt", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-purple-200 text-xs focus:border-purple-500 focus:outline-none bg-white font-mono"
              />
            </div>
          </div>
        )}

        {currentSource === "direct_url" && (
          <div className="p-3 bg-sky-50/60 border border-sky-200 rounded-lg text-xs text-sky-900 space-y-3">
            <span className="font-bold block">🔗 Прямая ссылка на изображение</span>
            <div>
              <label className="block text-[10px] font-bold text-sky-900 uppercase tracking-wider mb-1 font-mono">
                URL изображения
              </label>
              <input
                type="url"
                placeholder="https://example.com/image.jpg"
                value={config.singleFilePath || ""}
                onChange={(e) => handleConfigChange("singleFilePath", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-sky-200 text-xs focus:border-sky-500 focus:outline-none bg-white font-mono"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
