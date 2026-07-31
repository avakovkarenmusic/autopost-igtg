import React, { useState } from "react";
import { 
  Key, 
  Send, 
  Instagram, 
  MessageSquare, 
  Share2, 
  Twitter, 
  Facebook, 
  CheckCircle2, 
  HelpCircle,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Tv,
  Layers
} from "lucide-react";
import { AppConfig, PlatformId, PlatformAccount } from "../types";

interface ApiSettingsSectionProps {
  config: AppConfig;
  handleConfigChange: (field: keyof AppConfig, value: any) => void;
  activeDestination: PlatformId;
  setActiveDestination: (dest: PlatformId) => void;
  handleTestConnection: () => void;
  isLoadingFiles: boolean;
}

export default function ApiSettingsSection({
  config,
  handleConfigChange,
  activeDestination,
  setActiveDestination,
  handleTestConnection,
  isLoadingFiles
}: ApiSettingsSectionProps) {
  const [showTokens, setShowTokens] = useState<Record<string, boolean>>({});

  const toggleShowToken = (key: string) => {
    setShowTokens((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const platformsConfig = config.platforms || {
    telegram: true,
    instagram: true,
    threads: false,
    vk: false,
    x: false,
    facebook: false
  };

  const enabledPlatformIds = (Object.keys(platformsConfig) as PlatformId[]).filter(
    (id) => platformsConfig[id]
  );

  // Helper to retrieve all accounts for a specific platform
  const getAccountsForPlatform = (pId: PlatformId): PlatformAccount[] => {
    const allAccounts = config.platformAccounts || [];
    const filtered = allAccounts.filter((a) => a.platform === pId);

    if (filtered.length === 0) {
      // Fallback to legacy single fields as account #1
      const defaultAccount: PlatformAccount = {
        id: `${pId}-default-1`,
        platform: pId,
        name: `Основной канал / аккаунт`,
        telegramToken: config.telegramToken || "",
        telegramChatId: config.telegramChatId || "",
        instagramAccessToken: config.instagramAccessToken || "",
        instagramAccountId: config.instagramAccountId || "",
        threadsAccessToken: config.threadsAccessToken || "",
        threadsUserId: config.threadsUserId || "",
        vkAccessToken: config.vkAccessToken || "",
        vkGroupId: config.vkGroupId || "",
        xApiKey: config.xApiKey || "",
        xApiSecret: config.xApiSecret || "",
        facebookPageToken: config.facebookPageToken || "",
        facebookPageId: config.facebookPageId || ""
      };
      return [defaultAccount];
    }

    return filtered;
  };

  // Helper to update a specific account field
  const updateAccountField = (
    pId: PlatformId,
    accountIndex: number,
    field: keyof PlatformAccount,
    value: string
  ) => {
    const currentAccounts = [...(config.platformAccounts || [])];
    const pAccounts = getAccountsForPlatform(pId);

    // Ensure all pAccounts exist in currentAccounts
    let allAccountsInState = [...currentAccounts];
    pAccounts.forEach((acc) => {
      const exists = allAccountsInState.some((a) => a.id === acc.id);
      if (!exists) {
        allAccountsInState.push(acc);
      }
    });

    const targetAccount = pAccounts[accountIndex];
    if (!targetAccount) return;

    const targetIndexInState = allAccountsInState.findIndex((a) => a.id === targetAccount.id);
    if (targetIndexInState === -1) return;

    const updatedAccount = {
      ...allAccountsInState[targetIndexInState],
      [field]: value
    };

    allAccountsInState[targetIndexInState] = updatedAccount;
    handleConfigChange("platformAccounts", allAccountsInState);

    // Sync legacy single-fields if it's the 1st account
    if (accountIndex === 0) {
      if (pId === "telegram") {
        if (field === "telegramToken") handleConfigChange("telegramToken", value);
        if (field === "telegramChatId") handleConfigChange("telegramChatId", value);
      } else if (pId === "instagram") {
        if (field === "instagramAccessToken") handleConfigChange("instagramAccessToken", value);
        if (field === "instagramAccountId") handleConfigChange("instagramAccountId", value);
      } else if (pId === "threads") {
        if (field === "threadsAccessToken") handleConfigChange("threadsAccessToken", value);
        if (field === "threadsUserId") handleConfigChange("threadsUserId", value);
      } else if (pId === "vk") {
        if (field === "vkAccessToken") handleConfigChange("vkAccessToken", value);
        if (field === "vkGroupId") handleConfigChange("vkGroupId", value);
      } else if (pId === "x") {
        if (field === "xApiKey") handleConfigChange("xApiKey", value);
        if (field === "xApiSecret") handleConfigChange("xApiSecret", value);
      } else if (pId === "facebook") {
        if (field === "facebookPageToken") handleConfigChange("facebookPageToken", value);
        if (field === "facebookPageId") handleConfigChange("facebookPageId", value);
      }
    }
  };

  // Helper to add a new account to a platform
  const addAccountToPlatform = (pId: PlatformId) => {
    const pAccounts = getAccountsForPlatform(pId);
    const newIndex = pAccounts.length + 1;

    const newAccount: PlatformAccount = {
      id: `${pId}-${Date.now()}-${newIndex}`,
      platform: pId,
      name: `Канал / Аккаунт #${newIndex}`
    };

    const currentAccounts = [...(config.platformAccounts || [])];
    
    // Make sure initial accounts for pId are present in currentAccounts
    pAccounts.forEach((acc) => {
      if (!currentAccounts.some((a) => a.id === acc.id)) {
        currentAccounts.push(acc);
      }
    });

    currentAccounts.push(newAccount);
    handleConfigChange("platformAccounts", currentAccounts);
  };

  // Helper to remove an account
  const removeAccountFromPlatform = (pId: PlatformId, accountIndex: number) => {
    const pAccounts = getAccountsForPlatform(pId);
    if (pAccounts.length <= 1) return; // Keep at least 1

    const targetAccount = pAccounts[accountIndex];
    if (!targetAccount) return;

    let currentAccounts = [...(config.platformAccounts || [])];
    
    // Ensure existing accounts are populated
    pAccounts.forEach((acc) => {
      if (!currentAccounts.some((a) => a.id === acc.id)) {
        currentAccounts.push(acc);
      }
    });

    currentAccounts = currentAccounts.filter((a) => a.id !== targetAccount.id);
    handleConfigChange("platformAccounts", currentAccounts);

    // If removed account was #0, sync remaining #0 to legacy fields
    const remainingPAccounts = currentAccounts.filter((a) => a.platform === pId);
    if (accountIndex === 0 && remainingPAccounts.length > 0) {
      const newPrimary = remainingPAccounts[0];
      if (pId === "telegram") {
        handleConfigChange("telegramToken", newPrimary.telegramToken || "");
        handleConfigChange("telegramChatId", newPrimary.telegramChatId || "");
      } else if (pId === "instagram") {
        handleConfigChange("instagramAccessToken", newPrimary.instagramAccessToken || "");
        handleConfigChange("instagramAccountId", newPrimary.instagramAccountId || "");
      } else if (pId === "threads") {
        handleConfigChange("threadsAccessToken", newPrimary.threadsAccessToken || "");
        handleConfigChange("threadsUserId", newPrimary.threadsUserId || "");
      } else if (pId === "vk") {
        handleConfigChange("vkAccessToken", newPrimary.vkAccessToken || "");
        handleConfigChange("vkGroupId", newPrimary.vkGroupId || "");
      } else if (pId === "x") {
        handleConfigChange("xApiKey", newPrimary.xApiKey || "");
        handleConfigChange("xApiSecret", newPrimary.xApiSecret || "");
      } else if (pId === "facebook") {
        handleConfigChange("facebookPageToken", newPrimary.facebookPageToken || "");
        handleConfigChange("facebookPageId", newPrimary.facebookPageId || "");
      }
    }
  };

  const getPlatformIcon = (pId: PlatformId) => {
    switch (pId) {
      case "telegram": return <Send className="w-3.5 h-3.5 text-sky-500" />;
      case "instagram": return <Instagram className="w-3.5 h-3.5 text-rose-500" />;
      case "threads": return <MessageSquare className="w-3.5 h-3.5 text-purple-500" />;
      case "vk": return <Share2 className="w-3.5 h-3.5 text-blue-600" />;
      case "x": return <Twitter className="w-3.5 h-3.5 text-neutral-800" />;
      case "facebook": return <Facebook className="w-3.5 h-3.5 text-indigo-600" />;
    }
  };

  const getPlatformName = (pId: PlatformId) => {
    switch (pId) {
      case "telegram": return "Telegram";
      case "instagram": return "Instagram";
      case "threads": return "Threads";
      case "vk": return "ВКонтакте";
      case "x": return "X (Twitter)";
      case "facebook": return "Facebook";
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3">
        <div className="flex items-center gap-2">
          <Key className="w-5 h-5 text-neutral-900" />
          <div>
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-tight flex items-center gap-2">
              <span>6. Настройка API и каналов</span>
              <span className="text-[10px] font-mono font-normal normal-case px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300">
                Мульти-канальность активна
              </span>
            </h2>
            <p className="text-[11px] text-neutral-500 font-medium">
              Добавляйте неограниченное количество каналов/аккаунтов для каждой платформы.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={isLoadingFiles}
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Проверить соединения</span>
        </button>
      </div>

      {/* Info Notice */}
      <div className="p-3 bg-sky-50/80 border border-sky-200 text-sky-900 rounded-xl text-xs flex items-start gap-2.5">
        <Layers className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">Многоканальная публикация постов</p>
          <p className="text-[11px] text-sky-800 leading-relaxed">
            Вы можете подключить <strong>несколько Telegram-каналов, Instagram-профилей или VK-сообществ</strong>. При выполнении автопостинга ваш контент будет дублироваться во все привязанные каналы выбранной соцсети.
          </p>
        </div>
      </div>

      {/* Tabs Bar for active enabled platforms */}
      {enabledPlatformIds.length === 0 ? (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-medium">
          В разделе "5. Платформы" не выбрана ни одна социальная сеть. Пожалуйста, включите хотя бы одну платформу.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {enabledPlatformIds.map((pId) => {
              const count = getAccountsForPlatform(pId).length;
              return (
                <button
                  key={pId}
                  type="button"
                  onClick={() => setActiveDestination(pId)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 capitalize border ${
                    activeDestination === pId
                      ? "bg-neutral-900 text-white border-neutral-900 shadow-xs"
                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50"
                  }`}
                >
                  {getPlatformIcon(pId)}
                  <span>{getPlatformName(pId)}</span>
                  <span
                    className={`px-1.5 py-0.2 text-[10px] rounded-full font-mono font-bold ${
                      activeDestination === pId
                        ? "bg-neutral-700 text-emerald-400"
                        : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Accounts view for currently active platform */}
          {(() => {
            const accounts = getAccountsForPlatform(activeDestination);

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-neutral-900 font-mono uppercase tracking-wider">
                      Подключенные каналы / аккаунты ({getPlatformName(activeDestination)})
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-neutral-200 text-neutral-800 rounded-full font-mono">
                      Всего: {accounts.length}
                    </span>
                  </div>

                  {activeDestination === "telegram" && (
                    <a
                      href="https://t.me/BotFather"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-sky-600 font-bold hover:underline flex items-center gap-1"
                    >
                      <HelpCircle className="w-3 h-3" /> Справка @BotFather
                    </a>
                  )}
                </div>

                {/* Account Cards list */}
                <div className="space-y-3">
                  {accounts.map((acc, idx) => {
                    const tokenShowKey = `${activeDestination}-${idx}`;
                    const isShown = !!showTokens[tokenShowKey];

                    return (
                      <div
                        key={acc.id || `acc-${idx}`}
                        className="p-4 bg-white border border-neutral-200/90 rounded-xl space-y-3 shadow-2xs relative hover:border-neutral-300 transition-all"
                      >
                        {/* Account Header */}
                        <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                          <div className="flex items-center gap-2 flex-1 max-w-xs sm:max-w-md">
                            <span className="text-[11px] font-bold font-mono px-2 py-0.5 bg-neutral-900 text-white rounded-md shrink-0">
                              #{idx + 1}
                            </span>
                            <input
                              type="text"
                              value={acc.name || `Канал / Аккаунт #${idx + 1}`}
                              onChange={(e) =>
                                updateAccountField(activeDestination, idx, "name", e.target.value)
                              }
                              placeholder="Название или ярлык канала..."
                              className="text-xs font-bold text-neutral-900 bg-transparent border-b border-dashed border-neutral-300 focus:border-neutral-900 focus:outline-none px-1 py-0.5 w-full font-mono"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            {idx === 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-mono">
                                Основной
                              </span>
                            )}
                            {accounts.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeAccountFromPlatform(activeDestination, idx)}
                                className="px-2 py-1 text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition-all flex items-center gap-1 cursor-pointer"
                                title="Удалить этот канал"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                <span className="hidden sm:inline">Удалить</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Account Input Fields depending on platform */}
                        {activeDestination === "telegram" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Telegram Bot Token *
                              </label>
                              <div className="relative">
                                <input
                                  type={isShown ? "text" : "password"}
                                  placeholder="123456789:ABCdefGhIJKlmNo..."
                                  value={acc.telegramToken || ""}
                                  onChange={(e) =>
                                    updateAccountField(
                                      activeDestination,
                                      idx,
                                      "telegramToken",
                                      e.target.value
                                    )
                                  }
                                  className="w-full px-3 py-1.5 pr-8 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => toggleShowToken(tokenShowKey)}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                                >
                                  {isShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                ID Канала / Группы (@channel или -100...) *
                              </label>
                              <input
                                type="text"
                                placeholder="@my_channel или -100123456789"
                                value={acc.telegramChatId || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "telegramChatId",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {activeDestination === "instagram" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Meta Access Token *
                              </label>
                              <div className="relative">
                                <input
                                  type={isShown ? "text" : "password"}
                                  placeholder="EAAG..."
                                  value={acc.instagramAccessToken || ""}
                                  onChange={(e) =>
                                    updateAccountField(
                                      activeDestination,
                                      idx,
                                      "instagramAccessToken",
                                      e.target.value
                                    )
                                  }
                                  className="w-full px-3 py-1.5 pr-8 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => toggleShowToken(tokenShowKey)}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                                >
                                  {isShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Instagram Account ID *
                              </label>
                              <input
                                type="text"
                                placeholder="1784140000000000"
                                value={acc.instagramAccountId || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "instagramAccountId",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {activeDestination === "threads" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Threads Access Token
                              </label>
                              <input
                                type="password"
                                placeholder="THQ..."
                                value={acc.threadsAccessToken || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "threadsAccessToken",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Threads User ID
                              </label>
                              <input
                                type="text"
                                placeholder="threads_user_123"
                                value={acc.threadsUserId || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "threadsUserId",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {activeDestination === "vk" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                ВКонтакте Access Token
                              </label>
                              <input
                                type="password"
                                placeholder="vk1.a...."
                                value={acc.vkAccessToken || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "vkAccessToken",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                ID Сообщества VK (Group ID)
                              </label>
                              <input
                                type="text"
                                placeholder="-12345678"
                                value={acc.vkGroupId || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "vkGroupId",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {activeDestination === "x" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                X API Key
                              </label>
                              <input
                                type="text"
                                placeholder="x_key_..."
                                value={acc.xApiKey || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "xApiKey",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                X API Secret
                              </label>
                              <input
                                type="password"
                                placeholder="x_secret_..."
                                value={acc.xApiSecret || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "xApiSecret",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        {activeDestination === "facebook" && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Facebook Page Token
                              </label>
                              <input
                                type="password"
                                placeholder="EAA..."
                                value={acc.facebookPageToken || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "facebookPageToken",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1 font-mono">
                                Facebook Page ID
                              </label>
                              <input
                                type="text"
                                placeholder="1000123456789"
                                value={acc.facebookPageId || ""}
                                onChange={(e) =>
                                  updateAccountField(
                                    activeDestination,
                                    idx,
                                    "facebookPageId",
                                    e.target.value
                                  )
                                }
                                className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 text-xs focus:border-neutral-900 focus:outline-none bg-neutral-50/50 font-mono"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add New Channel Button */}
                <button
                  type="button"
                  onClick={() => addAccountToPlatform(activeDestination)}
                  className="w-full py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-2 border-dashed border-emerald-300 hover:border-emerald-400 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer font-mono shadow-2xs"
                >
                  <Plus className="w-4 h-4 text-emerald-600 font-bold" />
                  <span>
                    + Добавить ещё один {getPlatformName(activeDestination)} канал / аккаунт (#{accounts.length + 1})
                  </span>
                </button>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
