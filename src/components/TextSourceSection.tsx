import React, { useState } from "react";
import { 
  FileText, 
  Sparkles, 
  Hash, 
  Type, 
  Smile, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  FileCode, 
  MinusCircle
} from "lucide-react";
import { AppConfig, TextSourceType } from "../types";

interface TextSourceSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  newEmojiLabel: string;
  setNewEmojiLabel: (val: string) => void;
  newEmojiId: string;
  setNewEmojiId: (val: string) => void;
  handleInsertEmojiToPrompt: (emojiId: string, emojiSymbol: string) => void;
  handleRemoveEmoji: (index: number) => void;
  handleAddEmoji: () => void;
}

export default function TextSourceSection({
  config,
  handleConfigChange,
  newEmojiLabel,
  setNewEmojiLabel,
  newEmojiId,
  setNewEmojiId,
  handleInsertEmojiToPrompt,
  handleRemoveEmoji,
  handleAddEmoji
}: TextSourceSectionProps) {

  const textSource: TextSourceType = config.textSource || "ai_gen";

  return (
    <div className="space-y-4">
      {/* Block Header */}
      <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">
              3. Источник текста
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Откуда брать описание к публикации?
            </p>
          </div>
        </div>
      </div>

      {/* Mode Selector Options */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* AI Generation */}
        <button
          type="button"
          onClick={() => handleConfigChange("textSource", "ai_gen")}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            textSource === "ai_gen"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <Sparkles className={`w-4 h-4 ${textSource === "ai_gen" ? "text-amber-400" : "text-amber-500"}`} />
            {textSource === "ai_gen" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block">Генерация ИИ</span>
            <span className={`text-[10px] block ${textSource === "ai_gen" ? "text-neutral-300" : "text-neutral-500"}`}>
              Создание оригинального текста по картинке
            </span>
          </div>
        </button>

        {/* Fixed Template */}
        <button
          type="button"
          onClick={() => handleConfigChange("textSource", "fixed_template")}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            textSource === "fixed_template"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <FileCode className={`w-4 h-4 ${textSource === "fixed_template" ? "text-blue-400" : "text-blue-500"}`} />
            {textSource === "fixed_template" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block">Одинаковый шаблон</span>
            <span className={`text-[10px] block ${textSource === "fixed_template" ? "text-neutral-300" : "text-neutral-500"}`}>
              Единый заготовленный текст для всех постов
            </span>
          </div>
        </button>

        {/* No Caption */}
        <button
          type="button"
          onClick={() => handleConfigChange("textSource", "no_caption")}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[82px] ${
            textSource === "no_caption"
              ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
              : "bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <MinusCircle className={`w-4 h-4 ${textSource === "no_caption" ? "text-rose-400" : "text-rose-500"}`} />
            {textSource === "no_caption" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <div>
            <span className="text-xs font-bold block">Без подписей</span>
            <span className={`text-[10px] block ${textSource === "no_caption" ? "text-neutral-300" : "text-neutral-500"}`}>
              Публиковать чистое медиа без текста
            </span>
          </div>
        </button>
      </div>

      {/* Main Form Fields */}
      <div className="p-4 bg-neutral-50/80 border border-neutral-200/80 rounded-xl space-y-4">
        {/* Option 1: AI Prompt Generator Settings */}
        {textSource === "ai_gen" && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono flex items-center justify-between">
                <span>Промпт (Инструкция) для Gemini ИИ</span>
                <span className="text-amber-600">Google Gemini 3.6 Flash</span>
              </label>
              <textarea
                rows={3}
                value={config.geminiPrompt || ""}
                onChange={(e) => handleConfigChange("geminiPrompt", e.target.value)}
                placeholder="Напиши интересный и вовлекающий пост для Telegram-канала..."
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white resize-y font-medium"
              />
            </div>

            {/* Custom Telegram Emojis Picker Helper */}
            <div className="pt-2 border-t border-neutral-200/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-amber-500" /> Telegram Премиум Эмодзи
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-neutral-600">
                  <input
                    type="checkbox"
                    checked={config.useCustomEmoji || false}
                    onChange={(e) => handleConfigChange("useCustomEmoji", e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900 cursor-pointer"
                  />
                  <span>Использовать премиум эмодзи</span>
                </label>
              </div>

              {config.useCustomEmoji && (
                <div className="space-y-2.5 p-3 bg-white border border-neutral-200 rounded-lg">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block font-mono">
                    Кликните, чтобы вставить спецтег в промпт:
                  </span>
                  
                  <div className="flex flex-wrap gap-1.5">
                    {(config.customEmojiList || []).map((emoji, index) => (
                      <div
                        key={emoji.id + index}
                        className="flex items-center gap-1 px-2 py-1 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded text-xs transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => handleInsertEmojiToPrompt(emoji.id, emoji.label.split(" ")[0])}
                          className="font-medium text-neutral-800 hover:text-neutral-900 cursor-pointer"
                        >
                          {emoji.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveEmoji(index)}
                          className="text-neutral-400 hover:text-rose-600 ml-1"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add New Emoji Form */}
                  <div className="flex items-center gap-2 pt-2 border-t border-neutral-100">
                    <input
                      type="text"
                      placeholder="🔥 Название"
                      value={newEmojiLabel}
                      onChange={(e) => setNewEmojiLabel(e.target.value)}
                      className="px-2.5 py-1 rounded border border-neutral-200 text-xs w-32 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="ID (e.g. 536832...)"
                      value={newEmojiId}
                      onChange={(e) => setNewEmojiId(e.target.value)}
                      className="px-2.5 py-1 rounded border border-neutral-200 text-xs flex-1 font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddEmoji}
                      className="px-3 py-1 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Добавить
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Option 2: Fixed Template */}
        {textSource === "fixed_template" && (
          <div>
            <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
              Фиксированный шаблон подписи для всех постов
            </label>
            <textarea
              rows={3}
              value={config.fallbackCaption || ""}
              onChange={(e) => handleConfigChange("fallbackCaption", e.target.value)}
              placeholder="Введите текст подписи, который будет публиковаться со всеми картинками..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white resize-y font-medium"
            />
          </div>
        )}

        {/* Option 3: No Caption Notice */}
        {textSource === "no_caption" && (
          <div className="p-3 bg-neutral-100 rounded-lg text-xs text-neutral-600">
            Публикация будет содержать исключительно медиафайл без сопроводительного текста.
          </div>
        )}

        {/* Shared Title & Hashtag Extra Options */}
        {textSource !== "no_caption" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-neutral-200/60">
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono flex items-center gap-1">
                <Type className="w-3 h-3 text-neutral-400" /> Заголовок (в начале текста)
              </label>
              <input
                type="text"
                placeholder="Например: 📢 Новое в коллекции:"
                value={config.titlePrefix || ""}
                onChange={(e) => handleConfigChange("titlePrefix", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono flex items-center gap-1">
                <Hash className="w-3 h-3 text-neutral-400" /> Добавление хэштегов (в конце)
              </label>
              <input
                type="text"
                placeholder="#арт #дизайн #постинг #нейросеть"
                value={config.hashtags || ""}
                onChange={(e) => handleConfigChange("hashtags", e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white font-medium"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
