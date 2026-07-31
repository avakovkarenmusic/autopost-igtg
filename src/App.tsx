import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Folder, 
  Send, 
  CheckCircle2, 
  XCircle, 
  Settings2, 
  Bot, 
  Play, 
  Sparkles, 
  RefreshCw, 
  ExternalLink, 
  AlertCircle, 
  Calendar, 
  Upload, 
  Loader2, 
  Info,
  Clock,
  Database,
  Instagram,
  HelpCircle,
  Download,
  Trash2,
  Search,
  FileSpreadsheet,
  FileJson,
  Filter,
  Smile,
  Plus,
  MessageSquare,
  CalendarClock,
  Zap,
  Check,
  X,
  ImageIcon,
  Eye,
  EyeOff
} from "lucide-react";
import { AppConfig, LogEntry, StatusInfo, CustomEmojiItem, PublishMode, AutoPostingSchedule, Project, PlatformId } from "./types";
import StepsPanel from "./components/StepsPanel";
import FileManager from "./components/FileManager";

export default function App() {
  // Config state
  const [config, setConfig] = useState<AppConfig>({
    contentSource: "google",
    provider: "google",
    yandexToken: "",
    yandexPath: "",
    googleServiceAccount: "",
    googleFolderId: "",
    textSource: "ai_gen",
    fileOrder: "sequential",
    doNotReuse: true,
    platforms: {
      telegram: true,
      instagram: false,
      threads: false,
      vk: false,
      x: false,
      facebook: false,
    },
    telegramToken: "",
    telegramChatId: "",
    adminChatId: "",
    publishMode: "auto",
    scheduleIntervalMinutes: 60,
    schedule: {
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["10:00", "15:00", "20:00"],
      jitterMinutes: 15,
    },
    useCustomEmoji: false,
    customEmojiList: [
      { label: "🔥 Огонь", id: "5368324170671202286" },
      { label: "✨ Звезды", id: "5368324170671202287" },
      { label: "👑 Корона", id: "5368324170671202288" },
      { label: "💎 Алмаз", id: "5368324170671202289" },
      { label: "🚀 Ракета", id: "5368324170671202290" },
      { label: "🎯 Мишень", id: "5368324170671202291" },
    ],
    instagramAccessToken: "",
    instagramAccountId: "",
    activeDestination: "telegram",
    scheduleInterval: 60,
    scheduleMode: "schedule",
    geminiPrompt: "Напиши интересный и вовлекающий пост для Telegram-канала на основе этой картинки. Пиши СРАЗУ готовый текст поста, БЕЗ каких-либо вводных фраз вроде 'Вот пост:' или 'Предлагаю вариант:'. Текст должен быть лаконичным (строго до 800 символов). Используй эмодзи и подходящие хэштеги.",
    isActive: false,
  });

  // Projects Management State
  const [projects, setProjects] = useState<Project[]>([
    {
      id: "proj-default",
      name: "Основной проект",
      description: "Автоматический постинг визуального контента",
      status: "active",
      config: config,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stats: {
        totalPublished: 0,
        todayPublished: 0,
        errorsCount: 0,
        queueCount: 0,
      }
    }
  ]);
  const [activeProjectId, setActiveProjectId] = useState<string>("proj-default");

  const onSelectProject = (id: string) => {
    setActiveProjectId(id);
    const p = projects.find(proj => proj.id === id);
    if (p) setConfig(p.config);
  };

  const onCreateProject = (name: string, description?: string) => {
    const newProj: Project = {
      id: "proj-" + Date.now(),
      name,
      description,
      status: "idle",
      config: { ...config },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stats: {
        totalPublished: 0,
        todayPublished: 0,
        errorsCount: 0,
        queueCount: 0,
      }
    };
    setProjects(prev => [...prev, newProj]);
    setActiveProjectId(newProj.id);
  };

  const onToggleProjectStatus = (id: string) => {
    setProjects(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, status: p.status === "active" ? "paused" : "active" };
      }
      return p;
    }));
  };

  const onDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const filtered = projects.filter(p => p.id !== id);
    setProjects(filtered);
    if (activeProjectId === id) {
      setActiveProjectId(filtered[0].id);
      setConfig(filtered[0].config);
    }
  };

  const onDuplicateProject = (id: string) => {
    const target = projects.find(p => p.id === id);
    if (!target) return;
    const dup: Project = {
      ...target,
      id: "proj-" + Date.now(),
      name: `${target.name} (копия)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setProjects(prev => [...prev, dup]);
    setActiveProjectId(dup.id);
  };

  const onUpdateProjectName = (id: string, name: string) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, name } : p));
  };

  // User API Keys State (stored locally in browser)
  const [geminiKey, setGeminiKey] = useState(localStorage.getItem('geminiKey') || '');
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  useEffect(() => {
    localStorage.setItem('geminiKey', geminiKey);
  }, [geminiKey]);

  const getHeaders = () => ({
    "Content-Type": "application/json",
    "x-gemini-key": geminiKey
  });

  // Custom Emoji Input State
  const [newEmojiLabel, setNewEmojiLabel] = useState("");
  const [newEmojiId, setNewEmojiId] = useState("");

  const handleAddEmoji = () => {
    if (!newEmojiLabel.trim() || !newEmojiId.trim()) return;
    const list = config.customEmojiList || [];
    const updated = [...list, { label: newEmojiLabel.trim(), id: newEmojiId.trim() }];
    handleConfigChange("customEmojiList", updated);
    setNewEmojiLabel("");
    setNewEmojiId("");
  };

  const handleRemoveEmoji = (index: number) => {
    const list = config.customEmojiList || [];
    const updated = list.filter((_, i) => i !== index);
    handleConfigChange("customEmojiList", updated);
  };

  const handleInsertEmojiToPrompt = (emojiId: string, emojiSymbol: string = "🔥") => {
    const tag = `<tg-emoji emoji-id="${emojiId}">${emojiSymbol}</tg-emoji>`;
    handleConfigChange("geminiPrompt", (config.geminiPrompt || "") + " " + tag);
  };

  // Schedule management handlers
  const [newTimeSlot, setNewTimeSlot] = useState("12:00");

  const handleScheduleChange = (field: keyof AutoPostingSchedule, value: any) => {
    const currentSchedule: AutoPostingSchedule = config.schedule || {
      days: [1, 2, 3, 4, 5, 6, 0],
      times: ["10:00", "15:00", "20:00"],
      jitterMinutes: 15,
    };
    const updated = { ...currentSchedule, [field]: value };
    handleConfigChange("schedule", updated);
  };

  const toggleScheduleDay = (dayNum: number) => {
    const currentDays = config.schedule?.days || [1, 2, 3, 4, 5, 6, 0];
    let newDays: number[];
    if (currentDays.includes(dayNum)) {
      if (currentDays.length <= 1) return;
      newDays = currentDays.filter(d => d !== dayNum);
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
    const newTimes = currentTimes.filter(t => t !== slotToRemove);
    handleScheduleChange("times", newTimes);
  };

  // App metrics & logs
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState<StatusInfo>({
    isActive: false,
    totalPublished: 0
  });

  // Interactive utility states
  const [files, setFiles] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectMessage, setConnectMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Helper to fetch files list for a given configuration
  const fetchFilesForConfig = async (currentConfig: AppConfig) => {
    setIsLoadingFiles(true);
    try {
      const testRes = await fetch("/api/test-connection", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(currentConfig)
      });
      if (testRes.ok) {
        const data = await testRes.json();
        const fileList = data.files || [];
        setFiles(fileList);
        if (fileList.length > 0) {
          setSelectedFile(prev => {
            if (!prev) return null;
            const stillExists = fileList.find((f: any) => f.name === prev?.name);
            return stillExists || null;
          });
        }
      }
    } catch (e) {
      console.error("Error fetching files:", e);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleConfigChange = (field: keyof AppConfig, value: any) => {
    setConfig(prev => {
      const nextConfig = { ...prev, [field]: value };

      if (field === "platforms" && value) {
        nextConfig.publishToTelegram = !!value.telegram;
        nextConfig.publishToInstagram = !!value.instagram;
        if (value.instagram && !value.telegram) {
          nextConfig.activeDestination = "instagram";
        } else if (value.telegram && !value.instagram) {
          nextConfig.activeDestination = "telegram";
        }
      }

      fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextConfig)
      }).catch(err => console.error("Auto-save config failed:", err));

      if (field === "provider" || (field === "singleFilePath" && nextConfig.provider === "direct_url")) {
        fetchFilesForConfig(nextConfig);
      }
      return nextConfig;
    });
  };
  
  // Preview / Manual action states
  const [selectedFile, setSelectedFile] = useState<{ id: string; name: string } | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [previewCaption, setPreviewCaption] = useState("");
  const [isPostingManual, setIsPostingManual] = useState(false);
  const [manualScheduledTime, setManualScheduledTime] = useState("");
  const [manualPostResult, setManualPostResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // File uploading states (for local mode)
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Service modes & Scheduling selections
  const [serviceMode, setServiceMode] = useState<"single" | "semi_approval" | "auto">("single");
  const [singlePostTimeMode, setSinglePostTimeMode] = useState<"now" | "schedule">("now");
  const [cloudTimeMode, setCloudTimeMode] = useState<"datetime" | "interval">("interval");
  const [isSchedulingAll, setIsSchedulingAll] = useState(false);

  // History Filters & Management States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "failed">("all");
  const [destinationFilter, setDestinationFilter] = useState<"all" | PlatformId>("all");
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleExportHistory = (format: "json" | "csv") => {
    window.open(`/api/history/export?format=${format}`, "_blank");
  };

  const handleExportProfile = () => {
    window.open("/api/profile/export", "_blank");
  };

  const handleImportProfile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsSaving(true);
    setConnectMessage(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/profile/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed)
      });
      if (res.ok) {
        setConnectMessage({
          type: "success",
          text: "Полный профиль (все ключи, токены и история) успешно восстановлен из файла!"
        });
        fetchState();
      } else {
        const data = await res.json();
        setConnectMessage({
          type: "error",
          text: data.error || "Ошибка восстановления профиля из файла"
        });
      }
    } catch (err: any) {
      setConnectMessage({
        type: "error",
        text: `Неверный формат JSON файла профиля: ${err.message || String(err)}`
      });
    } finally {
      setIsSaving(false);
      e.target.value = "";
    }
  };

  const handleImportHistory = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setImportMessage(null);

    try {
      const text = await file.text();
      const format = file.name.toLowerCase().endsWith(".csv") ? "csv" : "json";

      const res = await fetch("/api/history/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, content: text, mode: "merge" })
      });

      const data = await res.json();
      if (res.ok) {
        setImportMessage({
          type: "success",
          text: `Успешно импортировано ${data.count} записей истории!`
        });
        fetchState();
      } else {
        setImportMessage({
          type: "error",
          text: data.error || "Ошибка при импорте файла истории"
        });
      }
    } catch (err: any) {
      setImportMessage({
        type: "error",
        text: `Не удалось прочитать файл: ${err.message || String(err)}`
      });
    } finally {
      setIsImporting(false);
      e.target.value = "";
    }
  };

  const handleClearHistory = async () => {
    try {
      const res = await fetch("/api/history/clear", { method: "POST" });
      if (res.ok) {
        fetchState();
        setImportMessage({ type: "success", text: "История публикаций успешно очищена." });
      }
    } catch (err: any) {
      setImportMessage({ type: "error", text: `Ошибка очистки: ${err.message || String(err)}` });
    }
  };

  const getPostUrl = (log: LogEntry): string | undefined => {
    if (log.postUrl) return log.postUrl;
    const dest = log.destination || "telegram";
    if (dest === "telegram" && log.telegramMessageId && config.telegramChatId) {
      const chatId = config.telegramChatId.trim();
      if (chatId.startsWith("@")) return `https://t.me/${chatId.substring(1)}/${log.telegramMessageId}`;
      if (chatId.startsWith("-100")) return `https://t.me/c/${chatId.substring(4)}/${log.telegramMessageId}`;
      if (chatId.startsWith("-")) return `https://t.me/c/${chatId.substring(1)}/${log.telegramMessageId}`;
      if (!isNaN(Number(chatId))) return `https://t.me/c/${chatId}/${log.telegramMessageId}`;
      return `https://t.me/${chatId}/${log.telegramMessageId}`;
    }
    return undefined;
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = searchQuery === "" || 
      log.fileName.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (log.caption && log.caption.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    const matchesDest = destinationFilter === "all" || (log.destination || "telegram") === destinationFilter;
    return matchesSearch && matchesStatus && matchesDest;
  });

  const activeDestination = config.activeDestination || "telegram";
  const setActiveDestination = (dest: PlatformId) => {
    handleConfigChange("activeDestination", dest);
    // Auto-save immediately when destination tab switches
    const nextConfig = { ...config, activeDestination: dest };
    setConfig(nextConfig);
    fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextConfig)
    }).catch(err => console.error("Auto-save config failed:", err));
  };

  // Fetch initial configuration & logs
  const fetchState = async () => {
    try {
      const configRes = await fetch("/api/config");
      let currentConfig = config;
      if (configRes.ok) {
        const configData = await configRes.json();
        setConfig(configData);
        currentConfig = configData;

        // Sync serviceMode state with config.publishMode
        if (configData.publishMode === "semi_approval") {
          setServiceMode("semi_approval");
        } else if (configData.publishMode === "auto") {
          setServiceMode("auto");
        } else {
          setServiceMode("single");
        }
      }
      
      const logsRes = await fetch("/api/logs");
      if (logsRes.ok) {
        const { logs: logsData, status: statusData } = await logsRes.json();
        setLogs(logsData);
        setStatus(statusData);
      }

      // Automatically retrieve files list for the provider
      await fetchFilesForConfig(currentConfig);
    } catch (e) {
      console.error("Error fetching status from backend:", e);
    }
  };

  useEffect(() => {
    fetchState();
    
    // Auto-refresh stats and logs every 10 seconds
    const interval = setInterval(async () => {
      try {
        const logsRes = await fetch("/api/logs");
        if (logsRes.ok) {
          const { logs: logsData, status: statusData } = await logsRes.json();
          setLogs(logsData);
          setStatus(statusData);
        }
      } catch (e) {
        console.error("Error background syncing stats:", e);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleSaveConfig = async (activateOverride?: boolean) => {
    setIsSaving(true);
    const updatedConfig = { 
      ...config, 
      isActive: activateOverride !== undefined ? activateOverride : config.isActive 
    };
    
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedConfig)
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        fetchState();
      }
    } catch (e) {
      console.error("Failed to save config:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    const nextActive = !config.isActive;
    handleConfigChange("isActive", nextActive);
    await handleSaveConfig(nextActive);
  };

  // Test current connection parameters
  const handleTestConnection = async () => {
    setIsConnecting(true);
    setConnectMessage(null);
    try {
      const res = await fetch("/api/test-connection", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(config)
      });
      const data = await res.json();
      if (res.ok) {
        setFiles(data.files || []);
        setConnectMessage({
          type: "success",
          text: `Успешно подключено! Найдено изображений в папке: ${data.count}.`
        });
        if (data.files && data.files.length > 0) {
          setSelectedFile(data.files[0]);
          setPreviewCaption("");
        }
      } else {
        setConnectMessage({
          type: "error",
          text: data.error || "Не удалось установить соединение. Проверьте правильность введенных данных."
        });
      }
    } catch (e: any) {
      setConnectMessage({
        type: "error",
        text: `Ошибка сети: ${e.message || String(e)}`
      });
    } finally {
      setIsConnecting(false);
    }
  };

  // Generate Gemini description preview for the selected image
  const handleGeneratePreview = async () => {
    if (!selectedFile) return;
    setIsGeneratingPreview(true);
    setPreviewCaption("");
    try {
      const res = await fetch("/api/generate-preview", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          config,
          fileName: selectedFile.name,
          fileId: selectedFile.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setPreviewCaption(data.caption);
      } else {
        setPreviewCaption(`Ошибка: ${data.error || "Не удалось сгенерировать описание."}`);
      }
    } catch (e: any) {
      setPreviewCaption(`Ошибка сети: ${e.message || String(e)}`);
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  // Trigger publication of the next image immediately
  const handlePostNow = async () => {
    setIsPostingManual(true);
    setManualPostResult(null);
    try {
      const res = await fetch("/api/post-now", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          config,
          customScheduledTime: manualScheduledTime || config.scheduledTargetTime
        })
      });
      const data = await res.json();
      if (res.ok) {
        const mode = data.entry?.publishMode || config.publishMode || "auto";
        let successMsg = `Изображение "${data.entry.fileName}" успешно опубликовано в ${config.activeDestination === "instagram" ? "Instagram" : "Telegram"}!`;
        if (mode === "semi_approval") {
          successMsg = `Изображение "${data.entry.fileName}" и готовый пост отправлены вам в ЛС на проверку!`;
        } else if (mode === "telegram_scheduled") {
          const timeStr = data.entry?.scheduledFor ? new Date(data.entry.scheduledFor).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : "указанное время";
          successMsg = `Изображение "${data.entry.fileName}" успешно отложено и поставлено в очередь! Сервер опубликует его ${timeStr}.`;
        }
        
        setManualPostResult({
          type: "success",
          text: successMsg
        });
        // Refresh logs and files
        fetchState();
        handleTestConnection();
      } else {
        setManualPostResult({
          type: "error",
          text: `Ошибка: ${data.error || "Не удалось опубликовать изображение."}`
        });
      }
    } catch (e: any) {
      setManualPostResult({
        type: "error",
        text: `Ошибка сети: ${e.message || String(e)}`
      });
    } finally {
      setIsPostingManual(false);
    }
  };

  const handleScheduleAll = async (targetTime: string) => {
    setIsSchedulingAll(true);
    setManualPostResult(null);
    try {
      // Auto-save current config first
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config)
      });

      const res = await fetch("/api/schedule-all", {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          config,
          startTime: targetTime || new Date().toISOString(),
          intervalMinutes: config.scheduleInterval || 60
        })
      });
      const data = await res.json();
      if (res.ok) {
        setManualPostResult({
          type: "success",
          text: `Все неопубликованные изображения (${data.scheduledCount}) успешно подготовлены и добавлены в очередь публикации!`
        });
        fetchState();
        handleTestConnection();
      } else {
        setManualPostResult({
          type: "error",
          text: `Ошибка: ${data.error || "Не удалось подготовить очередь."}`
        });
      }
    } catch (e: any) {
      setManualPostResult({
        type: "error",
        text: `Ошибка сети: ${e.message || String(e)}`
      });
    } finally {
      setIsSchedulingAll(false);
    }
  };

  // File Upload Handlers (for Local mode test)
  const processFiles = async (uploadedFiles: FileList) => {
    setIsUploading(true);
    try {
      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i];
        if (!file.type.startsWith("image/") && !file.name.endsWith('.svg')) continue;

        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            if (result && result.includes(",")) {
              resolve(result.split(",")[1]);
            } else {
              resolve(result || "");
            }
          };
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(file);
        });

        await fetch("/api/upload-local", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, base64 })
        });
      }
      // Refresh file list and status
      await handleTestConnection();
    } catch (e) {
      console.error("Error in processFiles:", e);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files);
    }
    e.target.value = ""; // Reset input so re-selecting same file triggers onChange
  };

  const handleDeleteFile = async (fileName: string) => {
    try {
      const res = await fetch("/api/files/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName })
      });
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
        if (selectedFile?.name === fileName) {
          setSelectedFile(data.files?.[0] || null);
        }
      }
    } catch (err) {
      console.error("Failed to delete file:", err);
    }
  };

  const handleClearFiles = async () => {
    try {
      const res = await fetch("/api/files/clear", { method: "POST" });
      if (res.ok) {
        setFiles([]);
        setSelectedFile(null);
      }
    } catch (err) {
      console.error("Failed to clear files:", err);
    }
  };

  const handleResetPublishStatus = async (fileName: string) => {
    try {
      const res = await fetch("/api/history/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Failed to reset publish status:", err);
    }
  };

  const handleResetAllPublishStatus = async () => {
    try {
      const res = await fetch("/api/history/clear", { method: "POST" });
      if (res.ok) {
        fetchState();
      }
    } catch (err) {
      console.error("Failed to clear history status:", err);
    }
  };

  // Scheduled Post actions

  const handleScheduledPublishNow = async (id: string) => {
    try {
      const res = await fetch("/api/scheduled/publish-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleScheduledCancel = async (id: string) => {
    try {
      const res = await fetch("/api/scheduled/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteLog = async (id: string, fileName?: string) => {
    try {
      const res = await fetch("/api/history/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, fileName })
      });
      if (res.ok) {
        fetchState();
      }
    } catch (e) {
      console.error("Failed to delete log entry:", e);
    }
  };

  const handleIntervalChange = (field: keyof AppConfig, rawValue: string) => {
    if (rawValue === "") {
      handleConfigChange(field, "");
      return;
    }
    const parsed = parseInt(rawValue, 10);
    if (!isNaN(parsed)) {
      handleConfigChange(field, Math.max(1, parsed));
    }
  };

  const getMinDateTimeString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    const tzOffset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-neutral-800 antialiased font-sans">
      
      {/* Sleek Minimalist Header */}
      <header className="bg-white border-b border-neutral-200/60 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 flex items-center justify-center text-white font-bold text-sm">
              P
            </div>
            <div>
              <h1 className="text-base font-bold text-neutral-900 tracking-tight" id="main-title">Poster AI</h1>
              <p className="text-[11px] text-neutral-500 font-medium">Автоматический постинг с умным описанием от Gemini</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-neutral-50 border border-neutral-200/60 text-neutral-600">
              <Clock className="w-3.5 h-3.5 text-neutral-400" />
              <span>Сервер: {new Date().toLocaleTimeString()}</span>
            </div>
            
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-neutral-50 border border-neutral-200/60 text-neutral-600">
              <Clock className="w-3.5 h-3.5 text-neutral-400" />
              <span>Режим:</span>
              <span className="font-bold text-neutral-900">
                {config.scheduleMode === "interval" 
                  ? `каждые ${config.scheduleInterval} мин` 
                  : `${config.schedule?.times?.length ?? 0} р/день`
                }
              </span>
            </div>

            <button
              onClick={handleToggleActive}
              disabled={isSaving}
              className={`px-3.5 py-1 rounded-full text-[11px] font-bold tracking-wide border transition-all flex items-center gap-1.5 cursor-pointer ${
                config.isActive 
                  ? "bg-neutral-900 border-neutral-900 text-white" 
                  : "bg-white border-neutral-200/80 hover:bg-neutral-50 text-neutral-700"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${config.isActive ? "bg-emerald-400 animate-pulse" : "bg-neutral-400"}`}></span>
              {config.isActive ? "АКТИВЕН" : "ПРИОСТАНОВЛЕН"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Google AI Studio API Key Banner */}
        <div className="max-w-5xl mx-auto mb-6 bg-white rounded-xl border border-neutral-200/80 p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-neutral-900 uppercase tracking-wider flex items-center gap-1.5">
                Google AI Studio API Key
              </h2>
              <p className="text-[11px] text-neutral-500 font-medium">
                Ключ для нейросети Gemini (создание постов и анализ фото). Сохраняется в вашем браузере.
              </p>
            </div>
          </div>
          <div className="w-full sm:w-80 relative shrink-0">
            <input
              type={showGeminiKey ? "text" : "password"}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Вставьте AI Studio API Key..."
              className="w-full pl-3 pr-8 py-2 rounded-lg border border-neutral-200 text-xs font-mono bg-neutral-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowGeminiKey(!showGeminiKey)}
              className="absolute right-2.5 top-2.5 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Core Workspace Layout */}
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="bg-white rounded-xl border border-neutral-200/60 p-6 space-y-6">
            
            <StepsPanel
              projects={projects}
              activeProjectId={activeProjectId}
              onSelectProject={onSelectProject}
              onCreateProject={onCreateProject}
              onToggleProjectStatus={onToggleProjectStatus}
              onDeleteProject={onDeleteProject}
              onDuplicateProject={onDuplicateProject}
              onUpdateProjectName={onUpdateProjectName}
              config={config}
              status={status}
              handleConfigChange={handleConfigChange}
              handleToggleActive={handleToggleActive}
              activeDestination={activeDestination}
              setActiveDestination={setActiveDestination}
              serviceMode={serviceMode}
              setServiceMode={setServiceMode}
              singlePostTimeMode={singlePostTimeMode}
              setSinglePostTimeMode={setSinglePostTimeMode}
              manualScheduledTime={manualScheduledTime}
              setManualScheduledTime={setManualScheduledTime}
              isPostingManual={isPostingManual}
              isSchedulingAll={isSchedulingAll}
              isLoadingFiles={isLoadingFiles}
              files={files}
              logs={logs}
              selectedFile={selectedFile}
              setSelectedFile={setSelectedFile}
              dragActive={dragActive}
              setDragActive={setDragActive}
              processFiles={processFiles}
              handleResetPublishHistory={handleResetAllPublishStatus}
              handleClearFiles={handleClearFiles}
              handleResetPublishStatus={handleResetPublishStatus}
              handleDeleteFile={handleDeleteFile}
              handleScheduleAll={handleScheduleAll}
              handlePostNow={handlePostNow}
              handleTestConnection={handleTestConnection}
              newEmojiLabel={newEmojiLabel}
              setNewEmojiLabel={setNewEmojiLabel}
              newEmojiId={newEmojiId}
              setNewEmojiId={setNewEmojiId}
              handleInsertEmojiToPrompt={handleInsertEmojiToPrompt}
              handleRemoveEmoji={handleRemoveEmoji}
              handleAddEmoji={handleAddEmoji}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              destinationFilter={destinationFilter}
              setDestinationFilter={setDestinationFilter}
              handleExportHistory={handleExportHistory}
              handleImportHistory={handleImportHistory}
              handleClearHistory={handleClearHistory}
              handleDeleteLog={handleDeleteLog}
              isImporting={isImporting}
              importMessage={importMessage}
              getPostUrl={getPostUrl}
              manualPostResult={manualPostResult}
            />

            {/* Action Buttons */}
            <div className="pt-4 border-t border-neutral-100 flex items-center justify-end">
              <button
                onClick={() => handleSaveConfig()}
                disabled={isSaving}
                className="px-5 py-2 bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" /> Сохранение...
                  </>
                ) : (
                  <>Сохранить настройки</>
                )}
              </button>
            </div>

            {/* Error & Success Messages */}
            {connectMessage && (
              <motion.div
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg border flex items-start gap-2 text-xs ${
                  connectMessage.type === "success" 
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {connectMessage.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="font-medium leading-relaxed">{connectMessage.text}</div>
              </motion.div>
            )}
          </div>

          {/* History Logs table */}
          <div className="bg-white rounded-xl border border-neutral-200/60 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-neutral-400" />
              <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight">Шаг 7: История публикаций</h2>
              <span className="text-[10px] font-bold text-neutral-500 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded font-mono ml-1">
                Всего: {logs.length}
              </span>
            </div>

            {/* Action Tools: Import, Export, Clear */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Import History */}
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200/80 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200">
                {isImporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-neutral-500" />}
                <span>Импортировать</span>
                <input
                  type="file"
                  accept=".json,.csv"
                  onChange={handleImportHistory}
                  className="hidden"
                  disabled={isImporting}
                />
              </label>

              {/* Export JSON */}
              <button
                onClick={() => handleExportHistory("json")}
                disabled={logs.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 disabled:opacity-40 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200 cursor-pointer"
                title="Скачать историю в формате JSON"
              >
                <FileJson className="w-3.5 h-3.5 text-amber-500" />
                <span>JSON</span>
              </button>

              {/* Export CSV */}
              <button
                onClick={() => handleExportHistory("csv")}
                disabled={logs.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-neutral-50 disabled:opacity-40 text-neutral-700 font-bold rounded-lg text-xs transition-all border border-neutral-200 cursor-pointer"
                title="Скачать историю в формате CSV (Excel)"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>CSV</span>
              </button>

              {/* Clear History */}
              {logs.length > 0 && (
                <button
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-xs transition-all border border-rose-200/60 cursor-pointer"
                  title="Очистить всю историю"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                </button>
              )}
            </div>
          </div>

          {/* Import message notice */}
          {importMessage && (
            <motion.div
              initial={{ opacity: 0, y: -2 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 rounded-lg border flex items-start gap-2 text-xs ${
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
              <div className="font-medium leading-relaxed">{importMessage.text}</div>
            </motion.div>
          )}

          {/* Filters Bar */}
          {logs.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-50/70 p-2.5 rounded-lg border border-neutral-200/60">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Поиск по названию файла или тексту..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-white"
                />
              </div>

              {/* Dropdown Filters */}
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
                  </select>
                </div>
              </div>
            </div>
          )}

          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-neutral-400 space-y-2">
              <Clock className="w-8 h-8 text-neutral-200 mx-auto" />
              <p className="text-xs font-bold text-neutral-500">
                {logs.length === 0 ? "История постов пуста" : "Записи по вашему запросу не найдены"}
              </p>
              <p className="text-[11px] text-neutral-400">
                {logs.length === 0 
                  ? "Логи публикаций и файл history.csv запишутся после первой отправки или после импорта" 
                  : "Попробуйте изменить параметры поиска или сбросить фильтры"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[440px] overflow-y-auto border border-neutral-100 rounded-lg">
              <table className="min-w-full divide-y divide-neutral-100">
                <thead className="sticky top-0 bg-neutral-50 z-10 shadow-2xs">
                  <tr>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Время</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Имя файла</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Источник</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Назначение</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Статус</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Ссылка</th>
                    <th className="px-4 py-3 text-left text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Опубликованный текст</th>
                    <th className="px-4 py-3 text-right text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">ID Публикации</th>
                    <th className="px-4 py-3 text-right text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">Удалить</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-xs">
                  {filteredLogs.map((log) => {
                    const postUrl = getPostUrl(log);
                    return (
                      <tr key={log.id + "-" + log.publishedAt} className="hover:bg-neutral-50/30 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap text-neutral-500 font-mono">
                          {new Date(log.publishedAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-neutral-900 font-semibold max-w-[150px] truncate">
                          {log.fileName}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-[10px] font-bold bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded font-mono uppercase">
                            {log.source === "local" ? "Локальная" : log.source}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                            (log.destination || "telegram") === "instagram" 
                              ? "bg-pink-50 text-pink-600 border border-pink-100" 
                              : "bg-sky-50 text-sky-600 border border-sky-100"
                          }`}>
                            {(log.destination || "telegram") === "instagram" ? "Instagram" : "Telegram"}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {log.status === "scheduled" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                              <CalendarClock className="w-3 h-3 text-purple-600 shrink-0" />
                              <span>Отложен до {log.scheduledFor ? new Date(log.scheduledFor).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}</span>
                            </span>
                          ) : log.status === "cancelled" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-neutral-100 text-neutral-500 border border-neutral-200">
                              Отменен
                            </span>
                          ) : log.status === "sent_for_approval" || log.publishMode === "semi_approval" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                              <MessageSquare className="w-3 h-3 text-sky-600" />
                              В ЛС на проверке
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              log.status === "success" 
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                                : "bg-rose-50 text-rose-800 border border-rose-100"
                            }`}>
                              {log.status === "success" ? "Опубликован" : "Ошибка"}
                            </span>
                          )}
                          {log.error && (
                            <div className="text-[10px] text-rose-500 mt-1 max-w-[130px] truncate" title={log.error}>
                              {log.error}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {log.status === "scheduled" ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleScheduledPublishNow(log.id)}
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded text-[10px] border border-emerald-200 transition-colors cursor-pointer"
                                title="Опубликовать прямо сейчас, не дожидаясь таймера"
                              >
                                Отправить сейчас
                              </button>
                              <button
                                onClick={() => handleScheduledCancel(log.id)}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded text-[10px] border border-rose-200 transition-colors cursor-pointer"
                                title="Отменить эту отложенную публикацию"
                              >
                                Отменить
                              </button>
                            </div>
                          ) : postUrl ? (
                            <a
                              href={postUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold rounded text-[11px] border border-sky-200/60 transition-colors"
                            >
                              <span>Открыть</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-neutral-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-neutral-600 max-w-[260px] truncate leading-normal" title={log.caption}>
                          {log.caption}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-neutral-500">
                          {log.telegramMessageId || log.instagramMediaId ? (
                            <span className="text-[10px] font-bold text-neutral-700 bg-neutral-100 border border-neutral-200 px-1.5 py-0.5 rounded">
                              {log.telegramMessageId || log.instagramMediaId}
                            </span>
                          ) : (
                            <span className="text-neutral-300">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <button
                            onClick={() => handleDeleteLog(log.id, log.fileName)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                            title="Удалить запись из истории"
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
      </div>
    </main>

      <footer className="bg-white border-t border-neutral-200/60 mt-16 py-8 text-center text-[11px] text-neutral-400 font-medium">
        <p>© 2026 Poster AI. Автоматическая дистрибуция визуального контента.</p>
      </footer>
    </div>
  );
}
