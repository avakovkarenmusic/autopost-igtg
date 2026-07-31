import React from "react";
import { 
  Zap, 
  RefreshCw, 
  MessageSquare, 
  CheckCircle2, 
  Info,
  Clock
} from "lucide-react";
import { AppConfig, PublishMode } from "../types";

interface OperatingModeSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  serviceMode: "single" | "semi_approval" | "auto";
  setServiceMode: (mode: "single" | "semi_approval" | "auto") => void;
}

export default function OperatingModeSection({
  config,
  handleConfigChange,
  serviceMode,
  setServiceMode
}: OperatingModeSectionProps) {

  const handleModeSelect = (mode: "single" | "semi_approval" | "auto") => {
    setServiceMode(mode);
    if (mode === "single") {
      handleConfigChange("publishMode", "single");
    } else if (mode === "semi_approval") {
      handleConfigChange("publishMode", "semi_approval");
    } else {
      handleConfigChange("publishMode", "auto");
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              7. Режим работы
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Выберите сценарий выполнения публикаций.
            </p>
          </div>
        </div>
      </div>

      {/* Modes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Single Post */}
        <button
          type="button"
          onClick={() => handleModeSelect("single")}
          className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[105px] ${
            serviceMode === "single"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <Zap className={`w-5 h-5 ${serviceMode === "single" ? "text-amber-400" : "text-amber-500"}`} />
            {serviceMode === "single" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block mb-0.5">Разовая публикация</span>
            <span className={`text-[11px] block leading-relaxed ${serviceMode === "single" ? "text-neutral-300" : "text-neutral-500"}`}>
              Единичная отправка выбраного файла сейчас или в указанное точное время
            </span>
          </div>
        </button>

        {/* Auto Posting */}
        <button
          type="button"
          onClick={() => handleModeSelect("auto")}
          className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[105px] ${
            serviceMode === "auto"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <RefreshCw className={`w-5 h-5 ${serviceMode === "auto" ? "text-emerald-400" : "text-emerald-500"}`} />
            {serviceMode === "auto" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block mb-0.5">Автопостинг</span>
            <span className={`text-[11px] block leading-relaxed ${serviceMode === "auto" ? "text-neutral-300" : "text-neutral-500"}`}>
              Полностью автономная публикация по расписанию или интервалу
            </span>
          </div>
        </button>

        {/* Semi Approval */}
        <div
          onClick={() => handleModeSelect("semi_approval")}
          className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[115px] ${
            serviceMode === "semi_approval"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <MessageSquare className={`w-5 h-5 ${serviceMode === "semi_approval" ? "text-sky-400" : "text-sky-500"}`} />
            {serviceMode === "semi_approval" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block mb-1">Через личные сообщения</span>
            {serviceMode === "semi_approval" ? (
              <div className="space-y-1 mt-1" onClick={(e) => e.stopPropagation()}>
                <label className="block text-[10px] text-sky-300 font-bold font-mono uppercase tracking-wider">
                  Ваш личный Telegram ID:
                </label>
                <input
                  type="text"
                  placeholder="Например: 987654321 (@userinfobot)"
                  value={config.adminChatId || ""}
                  onChange={(e) => handleConfigChange("adminChatId", e.target.value)}
                  className="w-full px-2.5 py-1 rounded-md border border-neutral-700 bg-neutral-800 text-white text-[11px] font-mono focus:outline-none focus:border-sky-400 font-bold"
                />
              </div>
            ) : (
              <span className="text-[11px] block leading-relaxed text-neutral-500">
                Бот генерирует пост и присылает вам в ЛС с кнопкой «Опубликовать»
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
