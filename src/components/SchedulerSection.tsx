import React, { useState } from "react";
import { 
  CalendarClock, 
  Clock, 
  Calendar, 
  Plus, 
  X, 
  CheckCircle2, 
  Globe, 
  Shuffle, 
  Zap,
  Timer
} from "lucide-react";
import { AppConfig, AutoPostingSchedule } from "../types";

interface SchedulerSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  serviceMode: "single" | "semi_approval" | "auto";
  singlePostTimeMode: "now" | "schedule";
  setSinglePostTimeMode: (mode: "now" | "schedule") => void;
  manualScheduledTime: string;
  setManualScheduledTime: (val: string) => void;
}

export default function SchedulerSection({
  config,
  handleConfigChange,
  serviceMode,
  singlePostTimeMode,
  setSinglePostTimeMode,
  manualScheduledTime,
  setManualScheduledTime
}: SchedulerSectionProps) {
  const [newTimeSlot, setNewTimeSlot] = useState("12:00");

  const scheduleType = config.scheduleType || "everyday";

  // Days mapping
  const weekDays = [
    { label: "Пн", val: 1 },
    { label: "Вт", val: 2 },
    { label: "Ср", val: 3 },
    { label: "Чт", val: 4 },
    { label: "Пт", val: 5 },
    { label: "Сб", val: 6 },
    { label: "Вс", val: 0 }
  ];

  const handleScheduleChange = (field: keyof AutoPostingSchedule, value: any) => {
    const currentSchedule: AutoPostingSchedule = config.schedule || {
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["10:00", "15:00", "20:00"],
      jitterMinutes: 15
    };
    const updated = { ...currentSchedule, [field]: value };
    handleConfigChange("schedule", updated);
  };

  const toggleScheduleDay = (dayNum: number) => {
    const currentDays = config.schedule?.days || [1, 2, 3, 4, 5, 6, 0];
    let newDays: number[];
    if (currentDays.includes(dayNum)) {
      if (currentDays.length <= 1) return;
      newDays = currentDays.filter((d) => d !== dayNum);
    } else {
      newDays = [...currentDays, dayNum].sort();
    }
    handleScheduleChange("days", newDays);
  };

  const addTimeSlot = () => {
    if (!newTimeSlot || !newTimeSlot.includes(":")) return;
    const currentTimes = config.schedule?.times || ["10:00", "15:00", "20:00"];
    if (currentTimes.includes(newTimeSlot)) return;
    const newTimes = [...currentTimes, newTimeSlot].sort();
    handleScheduleChange("times", newTimes);
  };

  const removeTimeSlot = (slotToRemove: string) => {
    const currentTimes = config.schedule?.times || ["10:00", "15:00", "20:00"];
    if (currentTimes.length <= 1) return;
    const newTimes = currentTimes.filter((t) => t !== slotToRemove);
    handleScheduleChange("times", newTimes);
  };

  const timezones = [
    { label: "Москва, СПб (UTC+3)", value: "Europe/Moscow" },
    { label: "Калининград (UTC+2)", value: "Europe/Kaliningrad" },
    { label: "Самара (UTC+4)", value: "Europe/Samara" },
    { label: "Екатеринбург (UTC+5)", value: "Asia/Yekaterinburg" },
    { label: "Омск (UTC+6)", value: "Asia/Omsk" },
    { label: "Новосибирск (UTC+7)", value: "Asia/Novosibirsk" },
    { label: "Иркутск (UTC+8)", value: "Asia/Irkutsk" },
    { label: "Владивосток (UTC+10)", value: "Asia/Vladivostok" },
    { label: "UTC / GMT", value: "UTC" }
  ];

  const getMinDateTimeString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    const tzOffset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              8. Планировщик
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Настройка времени, периодичности и случайного отклонения (джитера).
            </p>
          </div>
        </div>
      </div>

      {/* Case 1: Single Post Scheduling Options */}
      {serviceMode === "single" ? (
        <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xl space-y-3">
          <span className="text-xs font-bold text-neutral-800 block">Параметры разовой публикации:</span>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setSinglePostTimeMode("now")}
              className={`flex-1 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                singlePostTimeMode === "now"
                  ? "bg-neutral-900 text-white border-neutral-900 font-bold"
                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50 font-medium"
              }`}
            >
              <span className="text-xs block">⚡ Опубликовать прямо сейчас</span>
            </button>

            <button
              type="button"
              onClick={() => setSinglePostTimeMode("schedule")}
              className={`flex-1 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                singlePostTimeMode === "schedule"
                  ? "bg-neutral-900 text-white border-neutral-900 font-bold"
                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50 font-medium"
              }`}
            >
              <span className="text-xs block">🕒 Запланировать на точную дату и время</span>
            </button>
          </div>

          {singlePostTimeMode === "schedule" && (
            <div className="pt-2">
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                Выберите дату и время публикации:
              </label>
              <input
                type="datetime-local"
                min={getMinDateTimeString()}
                value={manualScheduledTime}
                onChange={(e) => setManualScheduledTime(e.target.value)}
                className="w-full sm:w-auto px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-mono"
              />
            </div>
          )}
        </div>
      ) : (
        /* Case 2: Auto Posting Schedule Settings */
        <div className="space-y-4">
          {/* Subtype selector */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: "everyday", name: "Каждый день", icon: Calendar },
              { id: "minutes", name: "Каждые N минут", icon: Timer },
              { id: "hours", name: "Каждые N часов", icon: Clock },
              { id: "days_of_week", name: "По дням недели", icon: CalendarClock },
              { id: "random", name: "Случайное время", icon: Shuffle }
            ].map((st) => {
              const Icon = st.icon;
              const isSelected = scheduleType === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleConfigChange("scheduleType", st.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[75px] ${
                    isSelected
                      ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
                      : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Icon className={`w-4 h-4 ${isSelected ? "text-amber-400" : "text-neutral-500"}`} />
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <span className="text-[11px] font-bold leading-tight">{st.name}</span>
                </button>
              );
            })}
          </div>

          {/* Form Controls */}
          <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xl space-y-4">
            {scheduleType === "minutes" && (
              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                  Интервал публикации (в минутах)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={config.scheduleIntervalMinutes || config.scheduleInterval || 60}
                  onChange={(e) => handleConfigChange("scheduleIntervalMinutes", parseInt(e.target.value) || 60)}
                  className="w-36 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-mono font-bold"
                />
              </div>
            )}

            {scheduleType === "hours" && (
              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                  Интервал публикации (в часах)
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={config.scheduleIntervalHours || 2}
                  onChange={(e) => handleConfigChange("scheduleIntervalHours", parseInt(e.target.value) || 2)}
                  className="w-36 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-mono font-bold"
                />
              </div>
            )}

            {(scheduleType === "everyday" || scheduleType === "days_of_week" || scheduleType === "random") && (
              <div className="space-y-3">
                {scheduleType === "days_of_week" && (
                  <div>
                    <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5 font-mono">
                      Выберите дни выхода постов:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {weekDays.map((d) => {
                        const isSelected = (config.schedule?.days || [1, 2, 3, 4, 5, 6, 0]).includes(d.val);
                        return (
                          <button
                            key={d.val}
                            type="button"
                            onClick={() => toggleScheduleDay(d.val)}
                            className={`w-9 h-9 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center border ${
                              isSelected
                                ? "bg-neutral-900 text-white border-neutral-900 shadow-2xs"
                                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-100"
                            }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Time Slots */}
                <div>
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5 font-mono">
                    Слоты времени публикаций:
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {(config.schedule?.times || ["10:00", "15:00", "20:00"]).map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-neutral-200 rounded-lg text-xs font-bold font-mono text-neutral-800 shadow-2xs"
                      >
                        <Clock className="w-3 h-3 text-neutral-400" />
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(t)}
                          className="text-neutral-400 hover:text-rose-600 ml-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={newTimeSlot}
                      onChange={(e) => setNewTimeSlot(e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-neutral-200 text-xs bg-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={addTimeSlot}
                      className="px-3 py-1 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Добавить время
                    </button>
                  </div>
                </div>

                {/* Jitter */}
                <div>
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                    Случайное смещение (Джиттер +/- минут)
                  </label>
                  <select
                    value={config.schedule?.jitterMinutes ?? 15}
                    onChange={(e) => handleScheduleChange("jitterMinutes", parseInt(e.target.value, 10))}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-mono font-bold"
                  >
                    <option value={0}>Точно в указанную минуту (0 мин)</option>
                    <option value={5}>+/- 5 минут</option>
                    <option value={10}>+/- 10 минут</option>
                    <option value={15}>+/- 15 минут</option>
                    <option value={30}>+/- 30 минут</option>
                    <option value={60}>+/- 60 минут</option>
                  </select>
                </div>
              </div>
            )}

            {/* Extra Working Hours & Timezone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-neutral-200/60">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <input
                    type="checkbox"
                    id="enable-working-hours"
                    checked={!!config.enableWorkingHours}
                    onChange={(e) => handleConfigChange("enableWorkingHours", e.target.checked)}
                    className="w-4 h-4 text-neutral-900 rounded border-neutral-300 focus:ring-0 cursor-pointer"
                  />
                  <label
                    htmlFor="enable-working-hours"
                    className="text-[10px] font-bold text-neutral-700 uppercase tracking-wider font-mono cursor-pointer select-none"
                  >
                    Ограничить рабочей дневной смены (Рабочие часы)
                  </label>
                </div>

                <div className={`flex items-center gap-2 transition-opacity ${config.enableWorkingHours ? "opacity-100" : "opacity-40 pointer-events-none"}`}>
                  <input
                    type="time"
                    disabled={!config.enableWorkingHours}
                    value={config.workingHoursStart || "09:00"}
                    onChange={(e) => handleConfigChange("workingHoursStart", e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-neutral-200 text-xs bg-white font-mono"
                  />
                  <span className="text-xs text-neutral-400 font-bold">—</span>
                  <input
                    type="time"
                    disabled={!config.enableWorkingHours}
                    value={config.workingHoursEnd || "22:00"}
                    onChange={(e) => handleConfigChange("workingHoursEnd", e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-neutral-200 text-xs bg-white font-mono"
                  />
                </div>
                {!config.enableWorkingHours && (
                  <p className="text-[10px] text-neutral-400 mt-1">Публикации разрешены круглосуточно 24/7</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                  Часовой пояс (Timezone)
                </label>
                <select
                  value={config.timezone || "Europe/Moscow"}
                  onChange={(e) => handleConfigChange("timezone", e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium"
                >
                  {timezones.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
