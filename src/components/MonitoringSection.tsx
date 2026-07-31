import React, { useState } from "react";
import { 
  Activity, 
  Play, 
  Pause, 
  Zap, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  ArrowUp, 
  ArrowDown, 
  Trash2, 
  ListOrdered, 
  Sparkles,
  Loader2,
  CalendarCheck
} from "lucide-react";
import { AppConfig, StatusInfo, LogEntry, QueueItem, PlatformId } from "../types";

interface MonitoringSectionProps {
  config: AppConfig;
  status: StatusInfo;
  handleToggleActive: () => void;
  handlePostNow: () => void;
  handleScheduleAll: (targetTime: string) => void;
  isPostingManual: boolean;
  isSchedulingAll: boolean;
  filesCount: number;
  logs: LogEntry[];
  manualPostResult: { type: "success" | "error"; text: string } | null;
}

export default function MonitoringSection({
  config,
  status,
  handleToggleActive,
  handlePostNow,
  handleScheduleAll,
  isPostingManual,
  isSchedulingAll,
  filesCount,
  logs,
  manualPostResult
}: MonitoringSectionProps) {
  const [scheduleStartTime, setScheduleStartTime] = useState("");

  // Derived queue statistics
  const todayStr = new Date().toISOString().split("T")[0];
  const publishedToday = logs.filter(
    (l) => l.status === "success" && l.publishedAt.startsWith(todayStr)
  ).length;
  const errorsToday = logs.filter(
    (l) => l.status === "failed" && l.publishedAt.startsWith(todayStr)
  ).length;

  const totalPublished = status.totalPublished || logs.filter((l) => l.status === "success").length;
  const remainingInQueue = filesCount;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              9. Мониторинг и управление
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Оперативный статус работы проекта, запуск и очередь задач.
            </p>
          </div>
        </div>

        {/* Major Scenario Execution Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePostNow}
            disabled={isPostingManual}
            className="px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            {isPostingManual ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-amber-400" />}
            <span>Опубликовать сейчас</span>
          </button>

          <button
            type="button"
            onClick={() => handleScheduleAll(scheduleStartTime || new Date().toISOString())}
            disabled={isSchedulingAll || filesCount === 0}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-300 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            {isSchedulingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarCheck className="w-3.5 h-3.5" />}
            <span>Запустить весь сценарий</span>
          </button>
        </div>
      </div>

      {/* Persistent Live Monitoring Banner / Status Screen */}
      <div className="p-4 bg-neutral-900 text-white rounded-xl shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-neutral-800 pb-3">
          {/* Status Indicator */}
          <div className="flex items-center gap-3">
            <span className={`w-3 h-3 rounded-full ${config.isActive ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">
                  {config.isActive ? "🟢 Проект работает" : "⏸️ Проект приостановлен"}
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-neutral-800 border border-neutral-700 text-neutral-300">
                  {config.publishMode === "semi_approval"
                    ? "ЛС Одобрение"
                    : config.publishMode === "single"
                    ? "Разовый постинг"
                    : "Автопостинг"}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Следующая проверка: {status.nextPost || "планируется по интервалу"}
              </p>
            </div>
          </div>

          {/* Quick Pause/Resume Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleActive}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                config.isActive
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30"
                  : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30"
              }`}
            >
              {config.isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{config.isActive ? "Пауза" : "Продолжить"}</span>
            </button>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-700/50">
            <span className="text-[10px] text-neutral-400 block font-mono">Опубликовано сегодня</span>
            <span className="text-base font-bold text-emerald-400 font-mono">{publishedToday}</span>
          </div>

          <div className="bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-700/50">
            <span className="text-[10px] text-neutral-400 block font-mono">Всего публикаций</span>
            <span className="text-base font-bold text-white font-mono">{totalPublished}</span>
          </div>

          <div className="bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-700/50">
            <span className="text-[10px] text-neutral-400 block font-mono">Ошибок сегодня</span>
            <span className="text-base font-bold text-rose-400 font-mono">{errorsToday}</span>
          </div>

          <div className="bg-neutral-800/80 p-2.5 rounded-lg border border-neutral-700/50">
            <span className="text-[10px] text-neutral-400 block font-mono">В очереди на обработку</span>
            <span className="text-base font-bold text-sky-400 font-mono">{remainingInQueue} файлов</span>
          </div>
        </div>
      </div>

      {/* Manual Execution Feedback Banner */}
      {manualPostResult && (
        <div
          className={`p-3 rounded-xl border flex items-start gap-2 text-xs font-medium ${
            manualPostResult.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {manualPostResult.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{manualPostResult.text}</span>
        </div>
      )}
    </div>
  );
}
