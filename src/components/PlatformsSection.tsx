import React from "react";
import { 
  Send, 
  Instagram, 
  Share2, 
  CheckCircle2, 
  MessageSquare,
  Globe,
  Twitter,
  Facebook
} from "lucide-react";
import { AppConfig, PlatformId } from "../types";

interface PlatformsSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  activeDestination: PlatformId;
  setActiveDestination: (dest: PlatformId) => void;
}

export default function PlatformsSection({
  config,
  handleConfigChange,
  activeDestination,
  setActiveDestination
}: PlatformsSectionProps) {

  const platformsMap: Record<PlatformId, { name: string; icon: any; color: string; hoverBg: string }> = {
    telegram: { name: "Telegram", icon: Send, color: "text-sky-500", hoverBg: "hover:bg-sky-50" },
    instagram: { name: "Instagram", icon: Instagram, color: "text-rose-500", hoverBg: "hover:bg-rose-50" },
    threads: { name: "Threads", icon: MessageSquare, color: "text-purple-500", hoverBg: "hover:bg-purple-50" },
    vk: { name: "VK", icon: Share2, color: "text-blue-600", hoverBg: "hover:bg-blue-50" },
    x: { name: "X (Twitter)", icon: Twitter, color: "text-neutral-800", hoverBg: "hover:bg-neutral-100" },
    facebook: { name: "Facebook", icon: Facebook, color: "text-indigo-600", hoverBg: "hover:bg-indigo-50" }
  };

  const platformsConfig = config.platforms || {
    telegram: true,
    instagram: true,
    threads: false,
    vk: false,
    x: false,
    facebook: false
  };

  const togglePlatform = (pId: PlatformId) => {
    const updated = { ...platformsConfig, [pId]: !platformsConfig[pId] };
    handleConfigChange("platforms", updated);
    // Auto sync activeDestination if current active was disabled
    if (!updated[activeDestination]) {
      const firstEnabled = (Object.keys(updated) as PlatformId[]).find(k => updated[k]);
      if (firstEnabled) setActiveDestination(firstEnabled);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              5. Платформы
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Выберите социальные сети для синхронной публикации постов.
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal Platforms Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
        {(Object.keys(platformsMap) as PlatformId[]).map((pId) => {
          const item = platformsMap[pId];
          const Icon = item.icon;
          const isEnabled = platformsConfig[pId];
          const isActive = activeDestination === pId;

          return (
            <div
              key={pId}
              onClick={() => togglePlatform(pId)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between min-h-[82px] ${
                isEnabled
                  ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
                  : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50 opacity-60"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Icon className={`w-4 h-4 ${isEnabled ? "text-white" : item.color}`} />
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={() => {}} // Handled by container onClick
                  className="w-4 h-4 text-emerald-500 rounded focus:ring-0 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-bold leading-tight truncate block">{item.name}</span>
                {isActive && isEnabled && (
                  <span className="text-[9px] font-bold px-1 rounded bg-emerald-500 text-white inline-block">
                    Активен
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
