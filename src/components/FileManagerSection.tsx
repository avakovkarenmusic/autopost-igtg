import React, { useState } from "react";
import { 
  FolderOpen, 
  Shuffle, 
  ArrowDownAZ, 
  RefreshCcw, 
  Trash2, 
  Upload, 
  CheckCircle2, 
  Eye, 
  X, 
  Check,
  Search,
  Grid,
  List
} from "lucide-react";
import { AppConfig, FileOrderType, LogEntry } from "../types";

interface FileManagerSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  files: { id: string; name: string }[];
  logs: LogEntry[];
  selectedFile: { id: string; name: string } | null;
  setSelectedFile: (file: { id: string; name: string } | null) => void;
  dragActive: boolean;
  setDragActive: (active: boolean) => void;
  processFiles: (files: FileList) => void;
  handleClearFiles: () => void;
  handleResetPublishStatus: (fileName: string) => void;
  handleDeleteFile: (fileName: string) => void;
}

export default function FileManagerSection({
  config,
  handleConfigChange,
  files,
  logs,
  selectedFile,
  setSelectedFile,
  dragActive,
  setDragActive,
  processFiles,
  handleClearFiles,
  handleResetPublishStatus,
  handleDeleteFile
}: FileManagerSectionProps) {
  const [fileSearch, setFileSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortOrder, setSortOrder] = useState<"name" | "date">("name");

  const fileOrder: FileOrderType = config.fileOrder || "sequential";
  const doNotReuse: boolean = config.doNotReuse !== undefined ? config.doNotReuse : true;

  // Build published mapping
  const publishedFilesSet = new Set(
    logs
      .filter((l) => l.status === "success" || l.status === "scheduled")
      .map((l) => l.fileName)
  );

  const filteredFiles = files
    .filter((f) => f.name.toLowerCase().includes(fileSearch.toLowerCase()))
    .sort((a, b) => {
      if (sortOrder === "name") {
        return a.name.localeCompare(b.name);
      }
      // Assuming a date property might exist or using name as a proxy for date sorting in absence of metadata.
      // If no date field, name sorting is the default fallback.
      return a.name.localeCompare(b.name); 
    });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              4. Файловый менеджер
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Порядок выборки и управление опубликованными изображениями.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortOrder("name")}
            className={`p-1.5 rounded-lg border transition-all ${
              sortOrder === "name" ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200"
            }`}
            title="Сортировать по имени"
          >
            <ArrowDownAZ className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-lg border transition-all ${
              viewMode === "grid" ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200"
            }`}
            title="Сетка"
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`p-1.5 rounded-lg border transition-all ${
              viewMode === "list" ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-600 border-neutral-200"
            }`}
            title="Список"
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sequence Settings Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* Sequential Order */}
        <button
          type="button"
          onClick={() => handleConfigChange("fileOrder", "sequential")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            fileOrder === "sequential"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ArrowDownAZ className={`w-4 h-4 ${fileOrder === "sequential" ? "text-blue-400" : "text-blue-500"}`} />
            <div>
              <span className="text-xs font-bold block">По порядку</span>
              <span className={`text-[10px] block ${fileOrder === "sequential" ? "text-neutral-300" : "text-neutral-500"}`}>
                Последовательно по алфавиту
              </span>
            </div>
          </div>
          {fileOrder === "sequential" && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
        </button>

        {/* Random Order */}
        <button
          type="button"
          onClick={() => handleConfigChange("fileOrder", "random")}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            fileOrder === "random"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Shuffle className={`w-4 h-4 ${fileOrder === "random" ? "text-amber-400" : "text-amber-500"}`} />
            <div>
              <span className="text-xs font-bold block">Случайный порядок</span>
              <span className={`text-[10px] block ${fileOrder === "random" ? "text-neutral-300" : "text-neutral-500"}`}>
                Случайная выборка файлов
              </span>
            </div>
          </div>
          {fileOrder === "random" && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
        </button>

        {/* Do Not Reuse Toggle */}
        <div
          onClick={() => handleConfigChange("doNotReuse", !doNotReuse)}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            doNotReuse
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <RefreshCcw className={`w-4 h-4 ${doNotReuse ? "text-emerald-400" : "text-neutral-400"}`} />
            <div>
              <span className="text-xs font-bold block">Не использовать повторно</span>
              <span className={`text-[10px] block ${doNotReuse ? "text-neutral-300" : "text-neutral-500"}`}>
                Пропускать уже опубликованные
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={doNotReuse}
            onChange={() => {}} // Controlled by parent div
            className="w-4 h-4 text-emerald-500 rounded focus:ring-0 cursor-pointer shrink-0"
          />
        </div>
      </div>

      {/* Filter and File List */}
      <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Поиск по названию файла..."
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-600">
            <span>
              Найдено: <b>{filteredFiles.length}</b> / {files.length}
            </span>
            {files.length > 0 && (
              <button
                type="button"
                onClick={handleClearFiles}
                className="text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-white border border-rose-200 px-2 py-1 rounded flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Очистить все
              </button>
            )}
          </div>
        </div>

        {/* Files Display */}
        {filteredFiles.length === 0 ? (
          <div className="py-8 text-center text-neutral-400 space-y-1 bg-white rounded-lg border border-neutral-200/60">
            <FolderOpen className="w-8 h-8 text-neutral-300 mx-auto" />
            <p className="text-xs font-bold text-neutral-600">Файлы отсутствуют</p>
            <p className="text-[10px]">Загрузите изображения выше или нажмите "Обновить список"</p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-[300px] overflow-y-auto pr-1">
            {filteredFiles.map((f) => {
              const isPublished = publishedFilesSet.has(f.name);
              const isSelected = selectedFile?.name === f.name;

              return (
                <div
                  key={f.id + f.name}
                  onClick={() => setSelectedFile(f)}
                  className={`p-2 rounded-lg border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "bg-neutral-900 text-white border-neutral-900 shadow-2xs"
                      : isPublished
                      ? "bg-neutral-100/80 text-neutral-400 border-neutral-200 opacity-70"
                      : "bg-white text-neutral-800 border-neutral-200 hover:border-neutral-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold truncate max-w-[80%]">{f.name}</span>
                    {isPublished && (
                      <span className="text-[9px] font-bold px-1 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                        Опубликован
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-neutral-200/30">
                    {isPublished && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetPublishStatus(f.name);
                        }}
                        className="text-[10px] text-amber-500 hover:text-amber-700 p-0.5"
                        title="Сбросить статус публикации"
                      >
                        <RefreshCcw className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFile(f.name);
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-700 p-0.5"
                      title="Удалить файл"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-neutral-200/60 max-h-[280px] overflow-y-auto bg-white rounded-lg border border-neutral-200">
            {filteredFiles.map((f) => {
              const isPublished = publishedFilesSet.has(f.name);
              const isSelected = selectedFile?.name === f.name;

              return (
                <div
                  key={f.id + f.name}
                  onClick={() => setSelectedFile(f)}
                  className={`p-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-neutral-900 text-white"
                      : isPublished
                      ? "bg-neutral-50 text-neutral-400"
                      : "hover:bg-neutral-50 text-neutral-800"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-semibold truncate">{f.name}</span>
                    {isPublished && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Опубликован
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isPublished && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResetPublishStatus(f.name);
                        }}
                        className="text-xs font-bold text-amber-600 hover:underline"
                      >
                        Сбросить
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFile(f.name);
                      }}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
