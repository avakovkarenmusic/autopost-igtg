import React, { useState } from "react";
import { 
  Calendar, 
  Search, 
  Filter, 
  Upload, 
  FileJson, 
  FileSpreadsheet, 
  Trash2, 
  ExternalLink, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Loader2, 
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { LogEntry, PlatformId } from "../types";

interface HistorySectionProps {
  logs: LogEntry[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  statusFilter: "all" | "success" | "failed";
  setStatusFilter: (val: "all" | "success" | "failed") => void;
  destinationFilter: "all" | PlatformId;
  setDestinationFilter: (val: "all" | PlatformId) => void;
  handleExportHistory: (format: "json" | "csv") => void;
  handleImportHistory: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleClearHistory: () => void;
  handleDeleteLog: (id: string, fileName?: string) => void;
  isImporting: boolean;
  importMessage: { type: "success" | "error"; text: string } | null;
  getPostUrl: (log: LogEntry) => string | undefined;
}

export default function HistorySection({
  logs,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  destinationFilter,
  setDestinationFilter,
  handleExportHistory,
  handleImportHistory,
  handleClearHistory,
  handleDeleteLog,
  isImporting,
  importMessage,
  getPostUrl
}: HistorySectionProps) {

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      searchQuery === "" ||
      log.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.caption && log.caption.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    const matchesDest =
      destinationFilter === "all" || (log.destination || "telegram") === destinationFilter;
    return matchesSearch && matchesStatus && matchesDest;
  });

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              10. История публикаций
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Полный лог прошлых отправок, ссылок на соцсети и ошибок.
            </p>
          </div>
        </div>

        {/* Tools: Import, Export, Clear */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200">
            {isImporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-neutral-500" />}
            <span>Импорт</span>
            <input
              type="file"
              accept=".json,.csv"
              onChange={handleImportHistory}
              className="hidden"
              disabled={isImporting}
            />
          </label>

          <button
            type="button"
            onClick={() => handleExportHistory("json")}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 disabled:opacity-40 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-amber-500" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportHistory("csv")}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 disabled:opacity-40 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>CSV</span>
          </button>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1 p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs transition-all border border-rose-200/60 cursor-pointer"
              title="Очистить историю"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            </button>
          )}
        </div>
      </div>

      {importMessage && (
        <div
          className={`p-3 rounded-lg border flex items-start gap-2 text-xs font-medium ${
            importMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {importMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{importMessage.text}</span>
        </div>
      )}

      {/* Filters Bar */}
      {logs.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-50/70 p-2.5 rounded-lg border border-neutral-200/60">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Поиск по названию файла или тексту..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-md border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-white border border-neutral-200 rounded-md px-2 py-1">
              <Filter className="w-3 h-3 text-neutral-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs bg-transparent focus:outline-none text-neutral-700 font-medium cursor-pointer"
              >
                <option value="all">Все статусы</option>
                <option value="success">Опубликованы</option>
                <option value="failed">Ошибки</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-neutral-200 rounded-md px-2 py-1">
              <select
                value={destinationFilter}
                onChange={(e) => setDestinationFilter(e.target.value as any)}
                className="text-xs bg-transparent focus:outline-none text-neutral-700 font-medium cursor-pointer"
              >
                <option value="all">Все каналы</option>
                <option value="telegram">Telegram</option>
                <option value="instagram">Instagram</option>
                <option value="threads">Threads</option>
                <option value="vk">VK</option>
                <option value="x">X</option>
                <option value="facebook">Facebook</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {filteredLogs.length === 0 ? (
        <div className="text-center py-12 text-neutral-400 space-y-2 bg-white rounded-xl border border-neutral-200/60">
          <Clock className="w-8 h-8 text-neutral-200 mx-auto" />
          <p className="text-xs font-bold text-neutral-500">
            {logs.length === 0 ? "История постов пуста" : "Записи по вашему запросу не найдены"}
          </p>
          <p className="text-[11px] text-neutral-400">
            {logs.length === 0
              ? "Логи публикаций запишутся после первой отправки постов"
              : "Попробуйте изменить параметры поиска"}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-neutral-200 rounded-xl bg-white shadow-2xs">
          <table className="min-w-full divide-y divide-neutral-100">
            <thead className="sticky top-0 bg-neutral-50 z-10">
              <tr>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Время
                </th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Имя файла
                </th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Платформа
                </th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Статус
                </th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Ссылка
                </th>
                <th className="px-3.5 py-2.5 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Текст
                </th>
                <th className="px-3.5 py-2.5 text-right text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
                  Удалить
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {filteredLogs.map((log) => {
                const url = getPostUrl(log);
                const isSuccess = log.status === "success";

                return (
                  <tr key={log.id + "-" + log.publishedAt} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-3.5 py-2.5 text-neutral-500 font-mono whitespace-nowrap">
                      {new Date(log.publishedAt).toLocaleString()}
                    </td>
                    <td className="px-3.5 py-2.5 font-bold text-neutral-900 truncate max-w-[140px]">
                      {log.fileName}
                    </td>
                    <td className="px-3.5 py-2.5 capitalize font-semibold text-neutral-700">
                      {log.destination || "telegram"}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          isSuccess
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {isSuccess ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <XCircle className="w-3 h-3 text-rose-500" />}
                        {isSuccess ? "Опубликован" : "Ошибка"}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-600 hover:underline flex items-center gap-1 font-bold text-[11px]"
                        >
                          <span>Открыть</span> <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-neutral-300 font-mono text-[10px]">—</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-neutral-600 truncate max-w-[200px]">
                      {log.caption || log.error || "—"}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteLog(log.id, log.fileName)}
                        className="text-neutral-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Удалить запись истории"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
