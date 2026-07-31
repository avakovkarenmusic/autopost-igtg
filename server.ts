import express from "express";
import path from "path";
import fs from "fs";
import { JWT } from "google-auth-library";
import { GoogleGenAI } from "@google/genai";
import { AppConfig, LogEntry, StatusInfo, CustomEmojiItem, PlatformId } from "./src/types";

const app = express();
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;

// Local paths
const DATA_DIR = process.env.VERCEL ? "/tmp/data" : path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");
const LOGS_FILE = path.join(DATA_DIR, "logs.json");
const LOCAL_IMAGES_DIR = path.join(DATA_DIR, "local_images");

// Ensure dirs and initial local images for demonstration/testing
function ensureDirs() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_IMAGES_DIR)) {
      fs.mkdirSync(LOCAL_IMAGES_DIR, { recursive: true });
    }
    
    // On Vercel, copy any existing repo files from root data/ to /tmp/data on start
    if (process.env.VERCEL) {
      const repoDataDir = path.join(process.cwd(), "data");
      const repoImagesDir = path.join(repoDataDir, "local_images");
      if (fs.existsSync(repoImagesDir)) {
        try {
          const files = fs.readdirSync(repoImagesDir);
          for (const file of files) {
            const srcPath = path.join(repoImagesDir, file);
            const destPath = path.join(LOCAL_IMAGES_DIR, file);
            if (!fs.existsSync(destPath) && fs.statSync(srcPath).isFile()) {
              fs.copyFileSync(srcPath, destPath);
            }
          }
        } catch (e) {
          console.warn("Could not copy initial repo images to /tmp:", e);
        }
      }
    }

    const historyPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
    if (!fs.existsSync(historyPath)) {
      fs.writeFileSync(historyPath, "", "utf-8");
    }
  } catch (err) {
    console.warn("Failed to ensure local data dirs:", err);
  }
}

// Write some dummy local images for instant testing on startup
function seedLocalImages() {
  ensureDirs();
}

seedLocalImages();

async function convertSvgToPngIfNeeded(buffer: Buffer, fileNameOrMime: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const isSvg = fileNameOrMime.endsWith(".svg") || fileNameOrMime === "image/svg+xml";
  if (!isSvg) {
    const ext = path.extname(fileNameOrMime).toLowerCase();
    const resolvedMime = fileNameOrMime.includes("/") 
      ? fileNameOrMime 
      : `image/${ext.substring(1) === 'jpg' ? 'jpeg' : (ext.substring(1) || 'jpeg')}`;
    return { buffer, mimeType: resolvedMime };
  }
  try {
    console.log(`[SVG Converter] Converting SVG input to real PNG buffer...`);
    const sharp = (await import("sharp")).default;
    const pngBuffer = await sharp(buffer).png().toBuffer();
    return { buffer: pngBuffer, mimeType: "image/png" };
  } catch (err: any) {
    console.error("[SVG Converter] Failed to convert SVG to PNG using sharp:", err);
    return { buffer, mimeType: "image/svg+xml" };
  }
}

// Configuration & Logs Reading/Writing
function readConfig(): AppConfig {
  ensureDirs();
  const defaultEmojiList: CustomEmojiItem[] = [
    { label: "🔥 Огонь", id: "5368324170671202286" },
    { label: "✨ Звезды", id: "5368324170671202287" },
    { label: "👑 Корона", id: "5368324170671202288" },
    { label: "💎 Алмаз", id: "5368324170671202289" },
    { label: "🚀 Ракета", id: "5368324170671202290" },
    { label: "🎯 Мишень", id: "5368324170671202291" },
  ];

  const defaultConfig: AppConfig = {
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
      days: [1, 2, 3, 4, 5, 6, 0], // Every day by default
      times: ["10:00", "15:00", "20:00"], // 3 times daily
      jitterMinutes: 15,
    },
    useCustomEmoji: false,
    customEmojiList: defaultEmojiList,
    instagramAccessToken: "",
    instagramAccountId: "",
    activeDestination: "telegram",
    publishToTelegram: true,
    publishToInstagram: false,
    scheduleInterval: 60,
    scheduleMode: "schedule",
    geminiPrompt: "Напиши интересный и вовлекающий пост для Telegram-канала на основе этой картинки. Пиши СРАЗУ готовый текст поста, БЕЗ каких-либо вводных фраз вроде 'Вот пост:' или 'Предлагаю вариант:'. Текст должен быть лаконичным (строго до 800 символов). Используй эмодзи и подходящие хэштеги.",
    fallbackCaption: "Оцените арт",
    isActive: false,
  };
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
      return { ...defaultConfig, ...parsed };
    } catch (e) {
      console.error("Failed to parse config.json, returning default", e);
    }
  }
  return defaultConfig;
}

function writeConfig(config: AppConfig) {
  ensureDirs();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
}

function readLogs(): LogEntry[] {
  ensureDirs();
  if (fs.existsSync(LOGS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(LOGS_FILE, "utf-8"));
    } catch (e) {
      console.error("Failed to parse logs.json, returning default", e);
    }
  }
  return [];
}

function writeLogs(logs: LogEntry[]) {
  ensureDirs();
  fs.writeFileSync(LOGS_FILE, JSON.stringify(logs, null, 2), "utf-8");
}

// Google Auth & API Helper
function getGoogleDriveClient(serviceAccountJson: string) {
  try {
    const sa = JSON.parse(serviceAccountJson);
    const client = new JWT({
      email: sa.client_email,
      key: sa.private_key,
      scopes: ["https://www.googleapis.com/auth/drive"],
    });
    return client;
  } catch (e) {
    throw new Error("Некорректный JSON сервисного аккаунта Google");
  }
}

async function listGoogleDriveFiles(client: JWT, folderId: string) {
  const tokenInfo = await client.authorize();
  const accessToken = tokenInfo.access_token;
  
  const query = `'${folderId}' in parents and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,thumbnailLink)&pageSize=1000`;
  
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ошибка Google Drive: ${errText}`);
  }
  
  const data = await res.json() as { files: any[] };
  return data.files || [];
}

async function downloadGoogleDriveFile(client: JWT, fileId: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const tokenInfo = await client.authorize();
  const accessToken = tokenInfo.access_token;
  
  // Fetch metadata first
  const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=mimeType,name`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const meta = await metaRes.json() as { mimeType: string; name: string };
  
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  
  if (!res.ok) {
    throw new Error(`Не удалось скачать файл из Google Drive: ${res.statusText}`);
  }
  
  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType: meta.mimeType || "image/jpeg",
  };
}

async function readGoogleDriveHistory(client: JWT, folderId: string): Promise<string> {
  const tokenInfo = await client.authorize();
  const accessToken = tokenInfo.access_token;
  
  const query = `'${folderId}' in parents and name = 'history.csv' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`;
  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  
  const searchData = await searchRes.json() as { files: any[] };
  if (searchData.files && searchData.files.length > 0) {
    const fileId = searchData.files[0].id;
    const downloadRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (downloadRes.ok) {
      return await downloadRes.text();
    }
  }
  return "";
}

async function writeGoogleDriveHistory(client: JWT, folderId: string, csvContent: string): Promise<void> {
  const tokenInfo = await client.authorize();
  const accessToken = tokenInfo.access_token;
  
  const query = `'${folderId}' in parents and name = 'history.csv' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`;
  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  
  const searchData = await searchRes.json() as { files: any[] };
  
  if (searchData.files && searchData.files.length > 0) {
    const fileId = searchData.files[0].id;
    const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
    await fetch(updateUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "text/csv; charset=utf-8",
      },
      body: csvContent,
    });
  } else {
    // Multipart creation
    const boundary = "multipart_boundary_drive_uploader";
    const metadata = {
      name: "history.csv",
      parents: [folderId],
      mimeType: "text/csv"
    };
    
    const body = [
      `--${boundary}`,
      "Content-Type: application/json; charset=UTF-8",
      "",
      JSON.stringify(metadata),
      `--${boundary}`,
      "Content-Type: text/csv; charset=UTF-8",
      "",
      csvContent,
      `--${boundary}--`,
      ""
    ].join("\r\n");
    
    const uploadUrl = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
    await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: body,
    });
  }
}

// Yandex.Disk API Helper
async function listYandexDiskFiles(token: string, folderPath: string) {
  const cleanPath = folderPath.startsWith("/") ? folderPath : `/${folderPath}`;
  const url = `https://cloud-api.yandex.net/v1/disk/resources?path=${encodeURIComponent(cleanPath)}&limit=1000`;
  const res = await fetch(url, {
    headers: { Authorization: `OAuth ${token.trim()}` },
  });
  
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ошибка Яндекс.Диска: ${errText}`);
  }
  
  const data = await res.json() as { _embedded?: { items: any[] } };
  const items = data._embedded?.items || [];
  return items.filter(item => item.type === "file");
}

async function downloadYandexDiskFile(token: string, filePath: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const url = `https://cloud-api.yandex.net/v1/disk/resources/download?path=${encodeURIComponent(filePath)}`;
  const res = await fetch(url, {
    headers: { Authorization: `OAuth ${token.trim()}` },
  });
  
  if (!res.ok) {
    throw new Error(`Не удалось получить ссылку скачивания Яндекс.Диска: ${res.statusText}`);
  }
  
  const data = await res.json() as { href: string };
  const downloadRes = await fetch(data.href);
  if (!downloadRes.ok) {
    throw new Error(`Ошибка при скачивании файла из Яндекс.Диска`);
  }
  
  const arrayBuffer = await downloadRes.arrayBuffer();
  const mimeType = downloadRes.headers.get("content-type") || "image/jpeg";
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType,
  };
}

async function readYandexDiskHistory(token: string, folderPath: string): Promise<string> {
  const filePath = `${folderPath}/history.csv`;
  try {
    const url = `https://cloud-api.yandex.net/v1/disk/resources/download?path=${encodeURIComponent(filePath)}`;
    const res = await fetch(url, {
      headers: { Authorization: `OAuth ${token.trim()}` },
    });
    if (!res.ok) return "";
    const data = await res.json() as { href: string };
    const contentRes = await fetch(data.href);
    if (contentRes.ok) {
      return await contentRes.text();
    }
  } catch (e) {
    // File doesn't exist yet
  }
  return "";
}

async function writeYandexDiskHistory(token: string, folderPath: string, csvContent: string): Promise<void> {
  const filePath = `${folderPath}/history.csv`;
  const uploadUrlRes = await fetch(`https://cloud-api.yandex.net/v1/disk/resources/upload?path=${encodeURIComponent(filePath)}&overwrite=true`, {
    headers: { Authorization: `OAuth ${token.trim()}` },
  });
  
  if (!uploadUrlRes.ok) {
    console.error("Yandex upload check failed:", await uploadUrlRes.text());
    return;
  }
  
  const uploadData = await uploadUrlRes.json() as { href: string };
  await fetch(uploadData.href, {
    method: "PUT",
    headers: { "Content-Type": "text/csv; charset=utf-8" },
    body: csvContent,
  });
}

// Telegram Posting Helper
async function postToTelegram(token: string, chatId: string, imageBuffer: Buffer, mimeType: string, fileName: string, caption: string, scheduleDate?: number): Promise<number> {
  // Telegram photo caption limit is strictly 1024 characters.
  // We truncate to 1020 characters and append "..." if it exceeds the limit.
  let cleanCaption = caption || "";
  if (cleanCaption.length > 1024) {
    cleanCaption = cleanCaption.substring(0, 1020) + "...";
  }

  const sendWithMode = async (parseMode?: string) => {
    const formData = new FormData();
    formData.append("chat_id", chatId);
    formData.append("caption", cleanCaption);
    if (parseMode) {
      formData.append("parse_mode", parseMode);
    }
    if (scheduleDate && scheduleDate > Math.floor(Date.now() / 1000) + 10) {
      formData.append("schedule_date", String(scheduleDate));
    }
    
    // Use SVG image support or convert to standard MIME
    const isSvg = fileName.endsWith('.svg') || mimeType === 'image/svg+xml';
    const uploadMime = isSvg ? 'image/png' : mimeType; // Telegram prefers png/jpeg
    const uploadName = isSvg ? fileName.replace('.svg', '.png') : fileName;

    const blob = new Blob([imageBuffer], { type: uploadMime });
    formData.append("photo", blob, uploadName);
    
    const url = `https://api.telegram.org/bot${token}/sendPhoto`;
    return await fetch(url, {
      method: "POST",
      body: formData,
    });
  };

  // Try with HTML parse mode first
  let res = await sendWithMode("HTML");
  
  if (!res.ok) {
    const err = await res.json() as any;
    console.warn("Failed sending photo with HTML parse_mode, retrying as plain text...", err.description, err);
    
    // Fallback: send without parse_mode (as plain text)
    res = await sendWithMode(undefined);
    if (!res.ok) {
      const finalErr = await res.json() as any;
      // Provide more detailed error message
      const errorMsg = finalErr.description || `Telegram API Error: ${res.statusText} (Status: ${res.status})`;
      console.error("Telegram post failed:", errorMsg);
      throw new Error(errorMsg);
    }
  }
  
  const data = await res.json() as { ok: boolean; result: { message_id: number } };
  return data.result.message_id;
}

// Helpers for resolving target platform destination & multi-account credentials
function getActiveDestination(config: AppConfig): PlatformId {
  if (config.activeDestination && config.platforms && config.platforms[config.activeDestination] === true) {
    return config.activeDestination;
  }
  if (config.platforms) {
    if (config.platforms.instagram && !config.platforms.telegram) return "instagram";
    if (config.platforms.telegram && !config.platforms.instagram) return "telegram";
    const enabled = (Object.keys(config.platforms) as PlatformId[]).find(p => config.platforms[p] === true);
    if (enabled) return enabled;
  }
  if (config.activeDestination) return config.activeDestination;
  if (config.publishToInstagram && !config.publishToTelegram) return "instagram";
  return "telegram";
}

function getInstagramCredentialsList(config: AppConfig): { accessToken: string; accountId: string; name?: string }[] {
  const list: { accessToken: string; accountId: string; name?: string }[] = [];
  const platformAccounts = config.platformAccounts || [];
  const igAccounts = platformAccounts.filter(a => a.platform === "instagram" && a.instagramAccessToken?.trim() && a.instagramAccountId?.trim());

  if (igAccounts.length > 0) {
    for (const acc of igAccounts) {
      list.push({
        accessToken: acc.instagramAccessToken!.trim().replace(/^["']|["']$/g, ''),
        accountId: acc.instagramAccountId!.trim(),
        name: acc.name,
      });
    }
  } else if (config.instagramAccessToken?.trim() && config.instagramAccountId?.trim()) {
    list.push({
      accessToken: config.instagramAccessToken.trim().replace(/^["']|["']$/g, ''),
      accountId: config.instagramAccountId.trim(),
      name: "Основной аккаунт",
    });
  }

  return list;
}

function getTelegramCredentialsList(config: AppConfig): { token: string; chatId: string; name?: string }[] {
  const list: { token: string; chatId: string; name?: string }[] = [];
  const platformAccounts = config.platformAccounts || [];
  const tgAccounts = platformAccounts.filter(a => a.platform === "telegram" && a.telegramToken?.trim() && (a.telegramChatId?.trim() || (a as any).chatId?.trim()));

  if (tgAccounts.length > 0) {
    for (const acc of tgAccounts) {
      list.push({
        token: acc.telegramToken!.trim(),
        chatId: (acc.telegramChatId || (acc as any).chatId)!.trim(),
        name: acc.name,
      });
    }
  } else if (config.telegramToken?.trim() && config.telegramChatId?.trim()) {
    list.push({
      token: config.telegramToken.trim(),
      chatId: config.telegramChatId.trim(),
      name: "Основной канал",
    });
  }

  return list;
}

function getPublicImageUrl(config: AppConfig, fileName: string, fileId: string, reqHost?: string): string {
  // Если singleFilePath — это готовый HTTP/HTTPS URL, отдаем его сразу
  if (config.singleFilePath && (config.singleFilePath.startsWith('http://') || config.singleFilePath.startsWith('https://'))) {
    return config.singleFilePath;
  }

  // Если direct_url, но по какой-то причине там не URL, а путь:
  if (config.provider === 'direct_url' && config.singleFilePath) {
    return config.singleFilePath;
  }

  let baseUrl = process.env.APP_URL;
  if ((!baseUrl || baseUrl === "MY_APP_URL" || baseUrl.includes("MY_APP_URL")) && reqHost) {
    baseUrl = reqHost.startsWith("http") ? reqHost : `https://${reqHost}`;
  }
  if (!baseUrl || baseUrl === "MY_APP_URL" || baseUrl.includes("MY_APP_URL")) {
    throw new Error("Не настроен публичный URL сервера (APP_URL). Для Instagram API необходима прямая HTTPS-ссылка на изображение. Укажите APP_URL в настройках сервера.");
  }
  baseUrl = baseUrl.replace(/\/$/, "");
  return `${baseUrl}/api/public-image?provider=${config.provider}&fileName=${encodeURIComponent(fileName)}&fileId=${fileId}`;
}

async function getInstagramPermalink(accessToken: string, mediaId: string): Promise<string | undefined> {
  try {
    const url = `https://graph.facebook.com/v20.0/${mediaId}?fields=permalink&access_token=${accessToken.trim()}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json() as { permalink?: string };
      return data.permalink;
    }
  } catch (e) {
    console.warn("Failed to get Instagram permalink:", e);
  }
  return undefined;
}

// Instagram Posting Helper
async function postToInstagram(accessToken: string, accountId: string, imageUrl: string, caption: string): Promise<string> {
  const cleanToken = String(accessToken || '').trim().replace(/^["']|["']$/g, '').replace(/[\r\n\t]/g, '');
  const cleanAccountId = accountId.trim();

  console.log("=== DEBUG POST TO INSTAGRAM ===");
  console.log("Token length:", cleanToken.length);
  console.log("Token starts with:", cleanToken.substring(0, 5));
  console.log("Account ID:", cleanAccountId);
  console.log("Image URL:", imageUrl);
  console.log("================================");

  if (!cleanToken) {
    throw new Error("Access Token не передан или пуст.");
  }
  if (!cleanAccountId) {
    throw new Error("Instagram Account ID не передан или пуст.");
  }

  if (cleanAccountId.startsWith("@") || isNaN(Number(cleanAccountId))) {
    throw new Error(`Указан некорректный ID бизнес-аккаунта Instagram ("${cleanAccountId}"). В поле ID должен быть указан числовой ID аккаунта (например: 17841400000000000), а не имя пользователя (@username).`);
  }

  // Requirement: Instagram does not support HTML tags, strip all of them
  const plainTextCaption = (caption || "").replace(/<[^>]*>/g, "").trim();

  // Step 1: Create container

  if (!cleanToken) {
    throw new Error("ТОКЕН ПУСТОЙ! Проверьте передачу accessToken из конфига.");
  }

  const requestBody = {
    image_url: imageUrl,
    caption: plainTextCaption,
    access_token: cleanToken,
  };

  const containerUrl = `https://graph.facebook.com/v20.0/${cleanAccountId}/media`;
  const containerRes = await fetch(containerUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });
  
  if (!containerRes.ok) {
    const errText = await containerRes.text();
    let parsedErr;
    try { parsedErr = JSON.parse(errText); } catch(e){}
    const message = parsedErr?.error?.message || errText;
    console.error("Instagram Container Creation Error:", errText);
    throw new Error(`Ошибка создания контейнера Instagram: ${message}`);
  }
  
  const containerData = await containerRes.json() as { id: string };
  const creationId = containerData.id;
  
  // Step 2: Publish container
  const publishUrl = `https://graph.facebook.com/v20.0/${cleanAccountId}/media_publish`;
  const publishRes = await fetch(publishUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      creation_id: creationId,
      access_token: cleanToken,
    }),
  });
  
  if (!publishRes.ok) {
    const errText = await publishRes.text();
    let parsedErr;
    try { parsedErr = JSON.parse(errText); } catch(e){}
    const message = parsedErr?.error?.message || errText;
    console.error("Instagram Publish Error:", errText);
    throw new Error(`Ошибка публикации в Instagram: ${message}`);
  }
  
  const publishData = await publishRes.json() as { id: string };
  return publishData.id;
}

// Clean up conversational fluff from Gemini
function cleanGeminiCaption(caption: string): string {
  if (!caption) return "";
  let text = caption.trim();
  
  // Remove markdown code block markers if Gemini wrapped the post in markdown like ```text ... ```
  if (text.startsWith("```")) {
    text = text.replace(/^```[a-zA-Z]*\n?|```$/g, "").trim();
  }
  
  // Remove conversational intros
  const patternsToRemove = [
    /^(вот\s+(ваш\s+)?пост\s*(для\s+телеграм(а|канала)?)?:?\s*\n*)/i,
    /^(вот\s+(интенсивный\s+|интересный\s+|вовлекающий\s+)?вариант\s*(поста)?:?\s*\n*)/i,
    /^(я\s+(подготовил|написал)\s+(для\s+вас\s+)?пост:?\s*\n*)/i,
    /^(предлагаю\s+(вам\s+)?(следующий\s+)?вариант\s*поста:?\s*\n*)/i,
    /^(текст\s+поста:?\s*\n*)/i,
    /^(готовый\s+пост:?\s*\n*)/i,
    /^(пост\s+для\s+telegram-канала:?\s*\n*)/i,
    /^(конечно,?\s*вот\s+пост:?\s*\n*)/i
  ];
  
  let modified = true;
  while (modified) {
    modified = false;
    for (const pattern of patternsToRemove) {
      if (pattern.test(text)) {
        text = text.replace(pattern, "").trim();
        modified = true;
      }
    }
  }
  
  return text;
}

// Helper to format direct Telegram post URL
function getTelegramPostUrl(chatId: string, messageId: number): string {
  if (!chatId || !messageId) return "";
  const cleanChat = chatId.trim();
  if (cleanChat.startsWith("@")) {
    return `https://t.me/${cleanChat.substring(1)}/${messageId}`;
  }
  if (cleanChat.startsWith("-100")) {
    return `https://t.me/c/${cleanChat.substring(4)}/${messageId}`;
  }
  if (cleanChat.startsWith("-")) {
    return `https://t.me/c/${cleanChat.substring(1)}/${messageId}`;
  }
  if (!isNaN(Number(cleanChat))) {
    return `https://t.me/c/${cleanChat}/${messageId}`;
  }
  return `https://t.me/${cleanChat}/${messageId}`;
}

function sanitizeMimeType(mimeType?: string, fileName?: string): string {
  let clean = (mimeType || '').toLowerCase().trim();
  if (!clean || clean === 'application/octet-stream' || clean === 'binary/octet-stream') {
    if (fileName) {
      const ext = path.extname(fileName).toLowerCase();
      if (ext === '.png') return 'image/png';
      if (ext === '.webp') return 'image/webp';
      if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
    }
    return 'image/jpeg';
  }
  if (clean === 'image/jpg') clean = 'image/jpeg';
  if (clean === 'image/svg+xml') clean = 'image/png';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(clean)) {
    if (fileName) {
      const ext = path.extname(fileName).toLowerCase();
      if (ext === '.png') return 'image/png';
      if (ext === '.webp') return 'image/webp';
    }
    return 'image/jpeg';
  }
  return clean;
}

// Core Publishing Engine
async function generateGeminiCaptionWithFallback(
  ai: GoogleGenAI,
  imageBuffer: Buffer,
  rawMimeType: string,
  promptText: string,
  fileName?: string
): Promise<string> {
  const models = ["gemini-3.6-flash", "gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-2.5-pro"];
  const sendMime = sanitizeMimeType(rawMimeType, fileName);
  const imagePart = {
    inlineData: {
      mimeType: sendMime,
      data: imageBuffer.toString("base64"),
    },
  };
  const textPart = { text: promptText };

  let lastError: any = null;

  for (const model of models) {
    try {
      console.log(`[Gemini] Attempting caption generation using model: ${model} (Mime: ${sendMime})`);
      const response = await ai.models.generateContent({
        model,
        contents: { parts: [imagePart, textPart] },
      });

      if (response && response.text) {
        console.log(`[Gemini] Successfully generated caption using model: ${model}`);
        return cleanGeminiCaption(response.text);
      }
    } catch (err: any) {
      console.warn(`[Gemini] Model ${model} failed, trying next fallback... Error:`, err?.message || err);
      lastError = err;
    }
  }

  throw lastError || new Error("Все доступные модели Gemini вернули ошибку или исчерпали квоту.");
}

async function publishNextImage(config: AppConfig, customScheduledTime?: string, reqHost?: string): Promise<LogEntry> {
  let files: { id?: string; name: string; mimeType?: string; [key: string]: any }[] = [];
  let historyCsv = "";
  
  if (config.provider === "google") {
    if (!config.googleServiceAccount || !config.googleFolderId) {
      throw new Error("Не заполнен Сервисный аккаунт или Folder ID Google Drive");
    }
    const client = getGoogleDriveClient(config.googleServiceAccount);
    files = await listGoogleDriveFiles(client, config.googleFolderId);
    historyCsv = await readGoogleDriveHistory(client, config.googleFolderId);
  } else if (config.provider === "yandex") {
    if (!config.yandexToken || !config.yandexPath) {
      throw new Error("Не заполнен OAuth токен или путь Яндекс.Диска");
    }
    files = await listYandexDiskFiles(config.yandexToken, config.yandexPath);
    historyCsv = await readYandexDiskHistory(config.yandexToken, config.yandexPath);
  } else if (config.provider === "direct_url") {
    if (!config.singleFilePath) {
      throw new Error("Не указан URL изображения");
    }
    files = [{ name: config.singleFilePath.split('/').pop() || "image", id: "direct_url" }];
    historyCsv = "";
  } else {
    // Local
    ensureDirs();
    const localFiles = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => {
      const ext = path.extname(f).toLowerCase();
      return [".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext);
    });
    files = localFiles.map(f => ({
      id: f,
      name: f,
      mimeType: f.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(f).substring(1) === 'jpg' ? 'jpeg' : path.extname(f).substring(1)}`
    }));
    const csvPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
    historyCsv = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, "utf-8") : "";
  }
  
  const hiddenFiles = config.hiddenFiles || [];
  const imageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".svg"];
  const imageFiles = files.filter(f => {
    if (config.provider === 'direct_url') return true;
    const ext = path.extname(f.name).toLowerCase();
    return imageExtensions.includes(ext) && f.name !== "history.csv" && !hiddenFiles.includes(f.name);
  });
  
  console.log("DEBUG: publishNextImage provider =", config.provider);
  console.log("DEBUG: publishNextImage files =", JSON.stringify(files));
  console.log("DEBUG: publishNextImage imageFiles =", JSON.stringify(imageFiles));
  
  if (imageFiles.length === 0) {
    throw new Error("В папке не найдены изображения (.jpg, .png, .webp, .svg)");
  }
  
  // Parse history.csv
  const publishedNames = new Set<string>();
  const lines = historyCsv.split("\n");
  for (const line of lines) {
    if (!line.trim()) continue;
    // Handle double-quote wrapping
    const parts = line.split('","');
    if (parts.length >= 2) {
      const name = parts[1].replace(/^"|"$/g, "").trim();
      publishedNames.add(name);
    }
  }
  
  // Find first unpublished
  const nextFile = imageFiles.find(f => !publishedNames.has(f.name));
  
  if (!nextFile) {
    throw new Error("Все доступные изображения уже были опубликованы!");
  }

  const fileId = nextFile.id || nextFile.resource_id || nextFile.name || `pub-${Date.now()}`;
  
  // Download file
  let imageBuffer: Buffer;
  let mimeType: string;
  
  if (config.provider === "google") {
    const client = getGoogleDriveClient(config.googleServiceAccount);
    const download = await downloadGoogleDriveFile(client, nextFile.id);
    imageBuffer = download.buffer;
    mimeType = download.mimeType;
  } else if (config.provider === "yandex") {
    const pathString = config.yandexPath.endsWith("/") ? `${config.yandexPath}${nextFile.name}` : `${config.yandexPath}/${nextFile.name}`;
    const download = await downloadYandexDiskFile(config.yandexToken, pathString);
    imageBuffer = download.buffer;
    mimeType = download.mimeType;
  } else if (config.provider === "direct_url") {
    const response = await fetch(config.singleFilePath!);
    if (!response.ok) throw new Error("Не удалось скачать изображение по прямой ссылке");
    const arrayBuffer = await response.arrayBuffer();
    imageBuffer = Buffer.from(arrayBuffer);
    mimeType = response.headers.get("content-type") || "image/jpeg";
  } else {
    const filePath = path.join(LOCAL_IMAGES_DIR, nextFile.name);
    imageBuffer = fs.readFileSync(filePath);
    mimeType = nextFile.name.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(nextFile.name).substring(1) === 'jpg' ? 'jpeg' : path.extname(nextFile.name).substring(1)}`;
  }

  // Convert SVG to PNG on the fly if needed
  const convertedImage = await convertSvgToPngIfNeeded(imageBuffer, mimeType || nextFile.name);
  imageBuffer = convertedImage.buffer;
  mimeType = convertedImage.mimeType;
  
  // Resolve active target platform destination dynamically
  const destination = getActiveDestination(config);
  const isInstagram = destination === "instagram";

  // Gemini analysis for caption
  let caption = "Пост сгенерирован автоматически.";

  if (config.textSource === 'no_caption') {
    caption = "";
  } else if (config.textSource === 'fixed_template') {
    caption = config.captionTemplate || "";
  } else {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: { "User-Agent": "aistudio-build" }
        }
      });
      
      let promptText = config.geminiPrompt || (isInstagram ? "Напиши интересный и вовлекающий пост для Instagram на основе этой картинки. Используй эмодзи и подходящие хэштеги." : "Напиши интересный и вовлекающий пост для Telegram-канала на основе этой картинки. Используй эмодзи и подходящие хэштеги.");
      promptText += "\n\nСТРОГОЕ ТРЕБОВАНИЕ: Выдавай ТОЛЬКО готовый чистый текст поста. Категорически запрещено добавлять какие-либо вводные фразы ('Вот пост:', 'Пост для канала:', 'Текст сформирован' и т.п.), комментарии или пояснения.";

      if (!isInstagram && config.useCustomEmoji && config.customEmojiList && config.customEmojiList.length > 0) {
        const validEmojis = config.customEmojiList.filter(e => e.id && e.id.trim());
        if (validEmojis.length > 0) {
          const emojiListStr = validEmojis.map(e => `${e.label} (ID: ${e.id.trim()})`).join(", ");
          promptText += `\n\nВАЖНО: Органично добавляй в текст поста премиум эмодзи Telegram, оформляя их строго как HTML-тег: <tg-emoji emoji-id="ID_ЭМОДЗИ">СИМВОЛ</tg-emoji>.\nДоступные ID премиум-эмодзи: ${emojiListStr}.\nПример применения: <tg-emoji emoji-id="5368324170671202286">🔥</tg-emoji>`;
        }
      }

      caption = await generateGeminiCaptionWithFallback(ai, imageBuffer, mimeType, promptText, nextFile.name);
      
      if (isInstagram) {
        // Instagram does not support HTML tags, strip all of them
        caption = caption.replace(/<[^>]*>/g, "").trim();
      }
    } catch (geminiError: any) {
      console.error("Gemini captioning failed, posting with fallback:", geminiError);
      caption = config.fallbackCaption || "Оцените арт";
    }
  }
  
  let logEntry: LogEntry;

  if (destination === "telegram") {
    const tgAccounts = getTelegramCredentialsList(config);
    if (tgAccounts.length === 0) {
      throw new Error("Не заполнен Telegram Bot Token или ID Канала в настройках API.");
    }

    // Post to Telegram
    const mode = config.publishMode || "auto";

    if (mode === "telegram_scheduled") {
      let scheduledTimeMs: number;
      const timeInput = customScheduledTime || config.scheduledTargetTime;
      
      if (timeInput && !isNaN(new Date(timeInput).getTime())) {
        scheduledTimeMs = new Date(timeInput).getTime();
        if (scheduledTimeMs <= Date.now()) {
          scheduledTimeMs = Date.now() + 60 * 1000;
        }
      } else {
        scheduledTimeMs = Date.now() + 10 * 1000;
      }
      
      logEntry = {
        id: fileId,
        fileName: nextFile.name,
        source: config.provider,
        publishedAt: new Date().toISOString(),
        destination: "telegram",
        publishMode: mode,
        scheduledFor: new Date(scheduledTimeMs).toISOString(),
        status: "scheduled",
        caption,
      };
    } else {
      let lastMessageId = 0;
      let lastPostUrl = "";

      try {
        for (const acc of tgAccounts) {
          let targetChatId = acc.chatId;
          if (mode === "semi_approval") {
            targetChatId = config.adminChatId?.trim() || acc.chatId;
          }

          const messageId = await postToTelegram(
            acc.token,
            targetChatId,
            imageBuffer,
            mimeType,
            nextFile.name,
            caption
          );
          lastMessageId = messageId;
          const url = mode === "semi_approval" ? undefined : getTelegramPostUrl(targetChatId, messageId);
          if (url) lastPostUrl = url;
        }
      } catch (tgError: any) {
        // Record failed log
        const failedEntry: LogEntry = {
          id: fileId,
          fileName: nextFile.name,
          source: config.provider,
          publishedAt: new Date().toISOString(),
          status: "failed",
          caption,
          destination: "telegram",
          publishMode: mode,
          error: tgError.message || String(tgError),
        };
        const logs = readLogs();
        logs.unshift(failedEntry);
        writeLogs(logs);
        throw tgError;
      }
      
      // Save success / approval log
      const isSemi = mode === "semi_approval";

      logEntry = {
        id: fileId,
        fileName: nextFile.name,
        source: config.provider,
        publishedAt: new Date().toISOString(),
        telegramMessageId: lastMessageId,
        destination: "telegram",
        publishMode: mode,
        status: isSemi ? "sent_for_approval" : "success",
        caption,
        postUrl: lastPostUrl || undefined,
      };
    }
  } else {
    // Post to Instagram
    const igAccounts = getInstagramCredentialsList(config);
    if (igAccounts.length === 0) {
      throw new Error("Не заполнен Токен доступа Meta API (Access Token) или ID бизнес-аккаунта Instagram в настройках API.");
    }

    const publicImageUrl = getPublicImageUrl(config, nextFile.name, fileId, reqHost);
    
    let lastMediaId = "";
    let lastPermalink = "";

    try {
      for (const acc of igAccounts) {
        if (acc.accountId.startsWith("@") || isNaN(Number(acc.accountId))) {
          throw new Error(`Указан некорректный ID бизнес-аккаунта Instagram ("${acc.accountId}"). В поле ID должен быть указан числовой ID аккаунта (например: 17841400000000000), а не имя пользователя (@username).`);
        }

        const mediaId = await postToInstagram(
          acc.accessToken,
          acc.accountId,
          publicImageUrl,
          caption
        );
        lastMediaId = mediaId;
        const permalink = await getInstagramPermalink(acc.accessToken, mediaId);
        if (permalink) lastPermalink = permalink;
      }
    } catch (igError: any) {
      // Record failed log
      const failedEntry: LogEntry = {
        id: fileId,
        fileName: nextFile.name,
        source: config.provider,
        publishedAt: new Date().toISOString(),
        status: "failed",
        caption,
        destination: "instagram",
        error: igError.message || String(igError),
      };
      const logs = readLogs();
      logs.unshift(failedEntry);
      writeLogs(logs);
      throw igError;
    }
    
    // Save success log
    logEntry = {
      id: fileId,
      fileName: nextFile.name,
      source: config.provider,
      publishedAt: new Date().toISOString(),
      instagramMediaId: lastMediaId,
      destination: "instagram",
      status: "success",
      caption,
      postUrl: lastPermalink || undefined,
    };
  }
  
  // Write to history.csv
  const csvRow = [
    logEntry.id,
    logEntry.fileName,
    logEntry.publishedAt,
    String(logEntry.telegramMessageId || logEntry.instagramMediaId || ""),
    logEntry.status,
    logEntry.caption.replace(/"/g, '""')
  ].map(val => `"${val}"`).join(",");
  
  const updatedCsv = (historyCsv.trim() ? historyCsv.trim() + "\n" : "") + csvRow + "\n";
  
  if (config.provider === "google") {
    const client = getGoogleDriveClient(config.googleServiceAccount);
    await writeGoogleDriveHistory(client, config.googleFolderId, updatedCsv);
  } else if (config.provider === "yandex") {
    await writeYandexDiskHistory(config.yandexToken, config.yandexPath, updatedCsv);
  } else {
    const csvPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
    fs.writeFileSync(csvPath, updatedCsv, "utf-8");
  }
  
  const logs = readLogs();
  logs.unshift(logEntry);
  writeLogs(logs);
  
  return logEntry;
}

// Helper to execute a scheduled post when its target time arrives
async function executeScheduledPost(entry: LogEntry, config: AppConfig, reqHost?: string): Promise<void> {
  let imageBuffer: Buffer;
  let mimeType: string;

  if (entry.source === "google") {
    if (!config.googleServiceAccount || !config.googleFolderId) {
      throw new Error("Не заполнен Сервисный аккаунт Google Drive");
    }
    const client = getGoogleDriveClient(config.googleServiceAccount);
    const files = await listGoogleDriveFiles(client, config.googleFolderId);
    const found = files.find(f => f.name === entry.fileName);
    if (!found) throw new Error(`Файл ${entry.fileName} не найден в Google Drive`);
    const download = await downloadGoogleDriveFile(client, found.id);
    imageBuffer = download.buffer;
    mimeType = download.mimeType;
  } else if (entry.source === "yandex") {
    const pathString = config.yandexPath.endsWith("/") ? `${config.yandexPath}${entry.fileName}` : `${config.yandexPath}/${entry.fileName}`;
    const download = await downloadYandexDiskFile(config.yandexToken, pathString);
    imageBuffer = download.buffer;
    mimeType = download.mimeType;
  } else {
    const filePath = path.join(LOCAL_IMAGES_DIR, entry.fileName);
    if (!fs.existsSync(filePath)) throw new Error(`Файл ${entry.fileName} не найден на сервере`);
    imageBuffer = fs.readFileSync(filePath);
    mimeType = entry.fileName.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(entry.fileName).substring(1) === 'jpg' ? 'jpeg' : path.extname(entry.fileName).substring(1)}`;
  }

  // Convert SVG to PNG on the fly if needed
  const convertedImage = await convertSvgToPngIfNeeded(imageBuffer, mimeType || entry.fileName);
  imageBuffer = convertedImage.buffer;
  mimeType = convertedImage.mimeType;

  const dest = entry.destination || getActiveDestination(config);

  if (dest === "instagram") {
    const igAccounts = getInstagramCredentialsList(config);
    if (igAccounts.length === 0) {
      throw new Error("Не заполнен Токен доступа Meta API (Access Token) или ID бизнес-аккаунта Instagram");
    }

    const publicImageUrl = getPublicImageUrl(config, entry.fileName, entry.id, reqHost);
    let lastMediaId = "";
    let lastPermalink = "";

    for (const acc of igAccounts) {
      if (acc.accountId.startsWith("@") || isNaN(Number(acc.accountId))) {
        throw new Error(`Указан некорректный ID бизнес-аккаунта Instagram ("${acc.accountId}"). В поле ID должен быть указан числовой ID аккаунта.`);
      }

      const mediaId = await postToInstagram(
        acc.accessToken,
        acc.accountId,
        publicImageUrl,
        entry.caption
      );
      lastMediaId = mediaId;
      const permalink = await getInstagramPermalink(acc.accessToken, mediaId);
      if (permalink) lastPermalink = permalink;
    }

    const logs = readLogs();
    const idx = logs.findIndex(l => l.id === entry.id);
    if (idx !== -1) {
      logs[idx].status = "success";
      logs[idx].instagramMediaId = lastMediaId;
      logs[idx].publishedAt = new Date().toISOString();
      if (lastPermalink) logs[idx].postUrl = lastPermalink;
      writeLogs(logs);
    }
  } else {
    // Telegram
    const tgAccounts = getTelegramCredentialsList(config);
    if (tgAccounts.length === 0) {
      throw new Error("Не заполнен Telegram Bot Token или ID Канала в настройках API");
    }

    let lastMessageId = 0;
    let lastPostUrl = "";

    for (const acc of tgAccounts) {
      const messageId = await postToTelegram(
        acc.token,
        acc.chatId,
        imageBuffer,
        mimeType,
        entry.fileName,
        entry.caption
      );
      lastMessageId = messageId;
      const tgUrl = getTelegramPostUrl(acc.chatId, messageId);
      if (tgUrl) lastPostUrl = tgUrl;
    }

    const logs = readLogs();
    const idx = logs.findIndex(l => l.id === entry.id);
    if (idx !== -1) {
      logs[idx].status = "success";
      logs[idx].telegramMessageId = lastMessageId;
      logs[idx].publishedAt = new Date().toISOString();
      if (lastPostUrl) logs[idx].postUrl = lastPostUrl;
      writeLogs(logs);
    }
  }
}

// 24/7 Scheduling Engine
let schedulerTimer: NodeJS.Timeout | null = null;
let lastCheckTime: string | undefined = undefined;
let nextPostTime: string | undefined = undefined;

function calculateNextScheduledPostTime(config: AppConfig, lastPublishMs: number): Date {
  const now = Date.now();
  const schedule = config.schedule;

  // If in interval mode, bypass schedule grid and use strict minutes interval
  if (config.scheduleMode === "interval") {
    const intervalMins = Math.max(1, config.scheduleInterval || 60);
    const fallbackMs = Math.max(now, lastPublishMs + intervalMins * 60 * 1000);
    return new Date(fallbackMs);
  }

  if (schedule && schedule.days && schedule.days.length > 0 && schedule.times && schedule.times.length > 0) {
    const jitterMs = (schedule.jitterMinutes || 0) * 60 * 1000;
    const minTime = Math.max(now, lastPublishMs + 5 * 60 * 1000); // At least 5 mins after last publish
    let bestNext: Date | null = null;

    // Search up to 14 days ahead
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      const checkDate = new Date(now + dayOffset * 24 * 60 * 60 * 1000);
      const dayOfWeek = checkDate.getDay();

      if (schedule.days.includes(dayOfWeek)) {
        for (const timeStr of schedule.times) {
          const [hoursStr, minsStr] = timeStr.split(":");
          const hours = parseInt(hoursStr, 10);
          const mins = parseInt(minsStr, 10);

            if (!isNaN(hours) && !isNaN(mins)) {
            // Calculate timezone offset for the target timezone
            const nowForOffset = new Date();
            const utcForOffset = new Date(nowForOffset.toLocaleString("en-US", { timeZone: "UTC" }));
            const tzForOffset = new Date(nowForOffset.toLocaleString("en-US", { timeZone: config.timezone || "UTC" }));
            const offsetMs = utcForOffset.getTime() - tzForOffset.getTime();

            // Create target time
            const slotDate = new Date(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate(), hours, mins, 0, 0);
            const targetMs = slotDate.getTime() + offsetMs;
            
            // Deterministic pseudo-random jitter based on slot date
            const pseudoRandom = Math.abs(Math.sin(targetMs)) * 10000;
            const jitterOffset = jitterMs > 0 ? ((pseudoRandom - Math.floor(pseudoRandom)) * 2 - 1) * jitterMs : 0;
            const finalTargetMs = targetMs + jitterOffset;
            
            if (finalTargetMs > minTime) {
              const candidate = new Date(finalTargetMs);
              if (!bestNext || candidate.getTime() < bestNext.getTime()) {
                bestNext = candidate;
              }
            }
          }
        }
      }
      if (bestNext && dayOffset >= 2) break;
    }

    if (bestNext) {
      return bestNext;
    }
  }

  // Fallback to scheduleInterval
  const intervalMins = Math.max(1, config.scheduleInterval || 60);
  const fallbackMs = Math.max(now, lastPublishMs + intervalMins * 60 * 1000);
  return new Date(fallbackMs);
}

function startScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }
  
  console.log("Scheduler tick started");
  
  // Tick every 15 seconds to check pending scheduled posts and auto-publishing interval
  schedulerTimer = setInterval(async () => {
    const config = readConfig();
    const logs = readLogs();
    
    // 1. Process delayed scheduled posts
    const scheduledToRun = logs.filter(
      l => l.status === "scheduled" && l.scheduledFor && new Date(l.scheduledFor).getTime() <= Date.now()
    );
    for (const entry of scheduledToRun) {
      console.log(`Executing delayed scheduled post for ${entry.fileName}...`);
      try {
        await executeScheduledPost(entry, config);
        console.log(`Successfully published scheduled post for ${entry.fileName}!`);
      } catch (e: any) {
        console.error(`Failed to publish scheduled post for ${entry.fileName}:`, e.message || String(e));
        const currentLogs = readLogs();
        const idx = currentLogs.findIndex(l => l.id === entry.id);
        if (idx !== -1) {
          currentLogs[idx].status = "failed";
          currentLogs[idx].error = e.message || String(e);
          writeLogs(currentLogs);
        }
      }
    }

    // 2. Auto-publishing interval check
    if (!config.isActive) {
      nextPostTime = undefined;
      return;
    }
    
    const lastSuccess = logs.filter(l => (l.status === "success" || l.status === "scheduled") && l.source === config.provider)
      .sort((a,b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())[0];
    const lastPublishMs = lastSuccess ? new Date(lastSuccess.publishedAt).getTime() : 0;
    const now = Date.now();
    
    lastCheckTime = new Date().toISOString();
    
    const nextTargetDate = calculateNextScheduledPostTime(config, lastPublishMs);
    nextPostTime = nextTargetDate.toISOString();
    
    console.log(`Scheduler tick: Now=${new Date(now).toISOString()}, LastPublish=${lastPublishMs ? new Date(lastPublishMs).toISOString() : 'never'}, NextTarget=${nextTargetDate.toISOString()}, Active=${config.isActive}`);

    if (now >= nextTargetDate.getTime()) {
      console.log("Time to auto-publish next image based on schedule...");
      try {
        await publishNextImage(config);
        console.log("Auto-publish step completed!");
      } catch (e: any) {
        console.error("Auto-publish failed in background timer:", e.message || String(e));
      }
    }
  }, 15000);
}

// Initialize Scheduler immediately (only in standard Node process, not serverless Vercel)
if (!process.env.VERCEL) {
  startScheduler();
}

// REST API Endpoints

// Get publicly accessible image for Instagram API to pull
app.get("/api/public-image", async (req, res) => {
  const { provider, fileName, fileId } = req.query as { provider?: string; fileName?: string; fileId?: string };
  try {
    if (!provider || !fileName) {
      res.status(400).send("Missing provider or fileName");
      return;
    }
    const config = readConfig();
    let imageBuffer: Buffer;
    let mimeType: string;
    
    if (provider === "google") {
      if (!fileId) {
        res.status(400).send("Google File ID missing");
        return;
      }
      const client = getGoogleDriveClient(config.googleServiceAccount);
      const download = await downloadGoogleDriveFile(client, fileId);
      imageBuffer = download.buffer;
      mimeType = download.mimeType;
    } else if (provider === "yandex") {
      const pathString = config.yandexPath.endsWith("/") ? `${config.yandexPath}${fileName}` : `${config.yandexPath}/${fileName}`;
      const download = await downloadYandexDiskFile(config.yandexToken, pathString);
      imageBuffer = download.buffer;
      mimeType = download.mimeType;
    } else {
      const filePath = path.join(LOCAL_IMAGES_DIR, fileName);
      if (!fs.existsSync(filePath)) {
        const decodedName = decodeURIComponent(fileName);
        const decodedPath = path.join(LOCAL_IMAGES_DIR, decodedName);
        if (fs.existsSync(decodedPath)) {
          imageBuffer = fs.readFileSync(decodedPath);
        } else {
          res.status(404).send("File not found");
          return;
        }
      } else {
        imageBuffer = fs.readFileSync(filePath);
      }
      mimeType = fileName.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(fileName).substring(1) === 'jpg' ? 'jpeg' : path.extname(fileName).substring(1)}`;
    }
    
    // Convert SVG to PNG on the fly if needed
    const convertedImage = await convertSvgToPngIfNeeded(imageBuffer, mimeType || fileName);
    imageBuffer = convertedImage.buffer;
    mimeType = convertedImage.mimeType;
    
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(imageBuffer);
  } catch (e: any) {
    console.error("Public image retrieval failed:", e);
    res.status(500).send(e.message || String(e));
  }
});

// Get configuration
app.get("/api/config", (req, res) => {
  res.json(readConfig());
});

// Update configuration
app.post("/api/config", (req, res) => {
  const newConfig = req.body as AppConfig;
  writeConfig(newConfig);
  // Restart scheduler to adapt immediately to new active state or interval
  startScheduler();
  res.json({ success: true, config: newConfig });
});

// Get logs and status info
app.get("/api/logs", (req, res) => {
  const logs = readLogs();
  const config = readConfig();
  
  const totalPublished = logs.filter(l => l.status === "success").length;
  
  const status: StatusInfo = {
    isActive: config.isActive,
    lastCheck: lastCheckTime,
    nextPost: config.isActive ? nextPostTime : undefined,
    totalPublished
  };
  
  res.json({ logs, status });
});

// Upload a local test image
app.post("/api/upload-local", (req, res) => {
  try {
    const { name, base64 } = req.body as { name: string; base64: string };
    if (!name || !base64) {
      res.status(400).json({ error: "Name and base64 fields are required" });
      return;
    }
    ensureDirs();
    const cleanName = path.basename(name);
    const filePath = path.join(LOCAL_IMAGES_DIR, cleanName);
    
    const buffer = Buffer.from(base64, 'base64');
    fs.writeFileSync(filePath, buffer);

    // Remove from hiddenFiles list when re-uploaded
    const config = readConfig();
    const hiddenFiles = config.hiddenFiles || [];
    const decoded = decodeURIComponent(cleanName);
    config.hiddenFiles = hiddenFiles.filter(h => h !== cleanName && h !== decoded);
    writeConfig(config);

    const files = fs.readdirSync(LOCAL_IMAGES_DIR)
      .filter(f => !f.toLowerCase().endsWith('.csv'))
      .filter(f => !config.hiddenFiles.includes(f));
    res.json({ success: true, fileName: cleanName, files: files.map(f => ({ name: f, id: f })) });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Test Connection and list files
app.post("/api/test-connection", async (req, res) => {
  const bodyConfig = (req.body || {}) as AppConfig;
  const serverConfig = readConfig();
  const config = { ...serverConfig, ...bodyConfig };
  const hiddenFiles = Array.from(new Set([
    ...(serverConfig.hiddenFiles || []),
    ...(bodyConfig.hiddenFiles || [])
  ]));
  try {
    if (config.provider === "google") {
      if (!config.googleServiceAccount || !config.googleFolderId) {
        res.status(400).json({ error: "Заполните Сервисный аккаунт и Folder ID Google Drive" });
        return;
      }
      const client = getGoogleDriveClient(config.googleServiceAccount);
      let files = await listGoogleDriveFiles(client, config.googleFolderId);
      files = files.filter(f => !hiddenFiles.includes(f.name) && !f.name.toLowerCase().endsWith('.csv'));
      res.json({ success: true, count: files.length, files: files });
    } else if (config.provider === "yandex") {
      if (!config.yandexToken || !config.yandexPath) {
        res.status(400).json({ error: "Заполните OAuth токен и путь к папке Яндекс.Диска" });
        return;
      }
      let files = await listYandexDiskFiles(config.yandexToken, config.yandexPath);
      files = files.filter(f => !hiddenFiles.includes(f.name) && !f.name.toLowerCase().endsWith('.csv'));
      res.json({ success: true, count: files.length, files: files });
    } else if (config.provider === "local") {
      ensureDirs();
      let files = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => !f.toLowerCase().endsWith('.csv'));
      files = files.filter(f => !hiddenFiles.includes(f));
      res.json({ success: true, count: files.length, files: files.map(f => ({ name: f, id: f })) });
    } else if (config.provider === "direct_url") {
      // Логируем для отладки
      console.log("DEBUG: direct_url provider, config:", JSON.stringify(config));
      
      // Проверяем наличие URL
      if (!config.singleFilePath) {
        console.log("DEBUG: direct_url no path");
        res.status(400).json({ error: "Не указан URL изображения" });
        return;
      }
      
      // Проверяем, что передана именно HTTP/HTTPS ссылка
      const isUrl = config.singleFilePath.startsWith("http://") || config.singleFilePath.startsWith("https://");
      
      if (!isUrl) {
        console.log("DEBUG: direct_url is not a valid HTTP/HTTPS link");
        res.status(400).json({ error: "Указанный путь не является прямой веб-ссылкой (должен начинаться с http:// или https://)" });
        return;
      }
      
      console.log("DEBUG: direct_url success, path:", config.singleFilePath);
      
      // Возвращаем объект, сохраняя ПОЛНУЮ ссылку в name или url
      res.json({ 
        success: true, 
        count: 1, 
        files: [{ 
          name: config.singleFilePath, // <-- Возвращаем ПОЛНЫЙ URL вместо одного только имени файла!
          id: "direct_url",
          url: config.singleFilePath
        }] 
      });
    } else {
      res.json({ success: true, count: 0, files: [] });
    }
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Schedule all unpublished images sequentially starting from a target time
app.post("/api/schedule-all", async (req, res) => {
  const { config, startTime, intervalMinutes } = req.body as {
    config: AppConfig;
    startTime: string;
    intervalMinutes?: number;
  };

  try {
    if (!startTime) {
      res.status(400).json({ error: "Необходимо указать стартовую дату и время" });
      return;
    }

    // 1. Fetch files from provider
    let files: { id?: string; name: string; mimeType?: string; [key: string]: any }[] = [];
    let historyCsv = "";
    
    if (config.provider === "google") {
      if (!config.googleServiceAccount || !config.googleFolderId) {
        res.status(400).json({ error: "Не заполнен Сервисный аккаунт или Folder ID Google Drive" });
        return;
      }
      const client = getGoogleDriveClient(config.googleServiceAccount);
      files = await listGoogleDriveFiles(client, config.googleFolderId);
      historyCsv = await readGoogleDriveHistory(client, config.googleFolderId);
    } else if (config.provider === "yandex") {
      if (!config.yandexToken || !config.yandexPath) {
        res.status(400).json({ error: "Не заполнен OAuth токен или путь Яндекс.Диска" });
        return;
      }
      files = await listYandexDiskFiles(config.yandexToken, config.yandexPath);
      historyCsv = await readYandexDiskHistory(config.yandexToken, config.yandexPath);
    } else {
      ensureDirs();
      const localFiles = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => {
        const ext = path.extname(f).toLowerCase();
        return [".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(ext);
      });
      files = localFiles.map(f => ({
        id: f,
        name: f,
        mimeType: f.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(f).substring(1) === 'jpg' ? 'jpeg' : path.extname(f).substring(1)}`
      }));
      const csvPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
      historyCsv = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, "utf-8") : "";
    }
    
    const hiddenFiles = config.hiddenFiles || [];
    const imageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".svg"];
    const imageFiles = files.filter(f => {
      const ext = path.extname(f.name).toLowerCase();
      return imageExtensions.includes(ext) && f.name !== "history.csv" && !hiddenFiles.includes(f.name);
    });
    
    if (imageFiles.length === 0) {
      res.status(400).json({ error: "Изображения не найдены в выбранном источнике" });
      return;
    }
    
    // Parse history.csv
    const publishedNames = new Set<string>();
    const lines = historyCsv.split("\n");
    for (const line of lines) {
      if (!line.trim()) continue;
      const parts = line.split('","');
      if (parts.length >= 2) {
        const name = parts[1].replace(/^"|"$/g, "").trim();
        publishedNames.add(name);
      }
    }
    
    // Find all unpublished files
    const unpublishedFiles = imageFiles.filter(f => !publishedNames.has(f.name));
    if (unpublishedFiles.length === 0) {
      res.status(400).json({ error: "Все доступные изображения уже были опубликованы!" });
      return;
    }

    // 2. Schedule each file sequentially
    const logs = readLogs();
    let currentScheduledTime = new Date(startTime).getTime();
    const intervalMs = (intervalMinutes || config.scheduleInterval || 60) * 60 * 1000;
    
    const newlyScheduled: LogEntry[] = [];
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });

    for (const nextFile of unpublishedFiles) {
      // Check if already scheduled in logs
      const alreadyScheduled = logs.some(
        l => l.fileName === nextFile.name && l.status === "scheduled"
      );
      if (alreadyScheduled) continue;

      // Download file to buffer
      let imageBuffer: Buffer;
      let mimeType: string;

      try {
        if (config.provider === "google") {
          const client = getGoogleDriveClient(config.googleServiceAccount);
          const download = await downloadGoogleDriveFile(client, nextFile.id);
          imageBuffer = download.buffer;
          mimeType = download.mimeType;
        } else if (config.provider === "yandex") {
          const pathString = config.yandexPath.endsWith("/") ? `${config.yandexPath}${nextFile.name}` : `${config.yandexPath}/${nextFile.name}`;
          const download = await downloadYandexDiskFile(config.yandexToken, pathString);
          imageBuffer = download.buffer;
          mimeType = download.mimeType;
        } else {
          const filePath = path.join(LOCAL_IMAGES_DIR, nextFile.name);
          imageBuffer = fs.readFileSync(filePath);
          mimeType = nextFile.name.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(nextFile.name).substring(1) === 'jpg' ? 'jpeg' : path.extname(nextFile.name).substring(1)}`;
        }

        // Convert SVG to PNG on the fly if needed
        const convertedImage = await convertSvgToPngIfNeeded(imageBuffer, mimeType || nextFile.name);
        imageBuffer = convertedImage.buffer;
        mimeType = convertedImage.mimeType;

        const schedDest = getActiveDestination(config);
        const isSchedInstagram = schedDest === "instagram";

        // Gemini caption
        let caption = "Пост сгенерирован автоматически.";
        try {
          let promptText = config.geminiPrompt || (isSchedInstagram ? "Напиши интересный и вовлекающий пост для Instagram на основе этой картинки. Используй эмодзи и подходящие хэштеги." : "Напиши интересный и вовлекающий пост для Telegram-канала на основе этой картинки. Используй эмодзи и подходящие хэштеги.");
          promptText += "\n\nСТРОГОЕ ТРЕБОВАНИЕ: Выдавай ТОЛЬКО готовый чистый текст поста. Категорически запрещено добавлять какие-либо вводные фразы ('Вот пост:', 'Пост для канала:', 'Текст сформирован' и т.п.), комментарии или пояснения.";

          if (!isSchedInstagram && config.useCustomEmoji && config.customEmojiList && config.customEmojiList.length > 0) {
            const validEmojis = config.customEmojiList.filter(e => e.id && e.id.trim());
            if (validEmojis.length > 0) {
              const emojiListStr = validEmojis.map(e => `${e.label} (ID: ${e.id.trim()})`).join(", ");
              promptText += `\n\nВАЖНО: Органично добавляй в текст поста премиум эмодзи Telegram, оформляя их строго как HTML-тег: <tg-emoji emoji-id="ID_ЭМОДЗИ">СИМВОЛ</tg-emoji>.\nДоступные ID премиум-эмодзи: ${emojiListStr}.\nПример применения: <tg-emoji emoji-id="5368324170671202286">🔥</tg-emoji>`;
            }
          }

          caption = await generateGeminiCaptionWithFallback(ai, imageBuffer, mimeType, promptText, nextFile.name);
          if (isSchedInstagram) {
            caption = caption.replace(/<[^>]*>/g, "").trim();
          }
        } catch (geminiError: any) {
          console.error(`Gemini failed for ${nextFile.name}:`, geminiError);
          caption = config.fallbackCaption || "Оцените арт";
        }

        const fileId = nextFile.id || nextFile.resource_id || nextFile.name || `pub-${Date.now()}-${Math.random()}`;

        const logEntry: LogEntry = {
          id: fileId,
          fileName: nextFile.name,
          source: config.provider,
          publishedAt: new Date().toISOString(),
          destination: schedDest,
          publishMode: "telegram_scheduled",
          scheduledFor: new Date(currentScheduledTime).toISOString(),
          status: "scheduled",
          caption,
        };

        logs.unshift(logEntry);
        newlyScheduled.push(logEntry);

        // Move to next slot
        currentScheduledTime += intervalMs;
      } catch (fileErr: any) {
        console.error(`Failed preparing scheduled post for ${nextFile.name}:`, fileErr);
      }
    }

    if (newlyScheduled.length === 0) {
      res.status(400).json({ error: "Не удалось запланировать новые посты (возможно, они уже в очереди)." });
      return;
    }

    writeLogs(logs);
    await syncHistoryCsvFromLogs(logs);

    res.json({ success: true, scheduledCount: newlyScheduled.length, entries: newlyScheduled });
  } catch (err: any) {
    res.status(500).json({ error: err.message || String(err) });
  }
});

// Post next image now (manually)
app.post("/api/post-now", async (req, res) => {
  const { config, customScheduledTime } = req.body as { config?: AppConfig; customScheduledTime?: string };
  const effectiveConfig = config || (req.body as AppConfig);
  try {
    const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host) as string;
    const protocol = (req.headers['x-forwarded-proto'] || req.protocol || 'https') as string;
    const reqHost = hostHeader ? `${protocol.split(',')[0]}://${hostHeader.split(',')[0]}` : undefined;

    const entry = await publishNextImage(effectiveConfig, customScheduledTime, reqHost);
    res.json({ success: true, entry });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

async function syncHistoryCsvFromLogs(logs: LogEntry[]) {
  const config = readConfig();
  let csvStr = '"Date","FileName","Caption"\n';
  logs.forEach(l => {
    if (l.status === "success" || l.status === "sent_for_approval" || l.status === "scheduled") {
      const cleanCap = (l.caption || "").replace(/"/g, '""').replace(/\n/g, ' ');
      csvStr += `"${l.publishedAt}","${l.fileName}","${cleanCap}"\n`;
    }
  });

  ensureDirs();
  const csvPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
  fs.writeFileSync(csvPath, csvStr, "utf-8");

  if (config.provider === "yandex" && config.yandexToken && config.yandexPath) {
    try {
      await writeYandexDiskHistory(config.yandexToken, config.yandexPath, csvStr);
    } catch (err) {
      console.error("Yandex history sync error:", err);
    }
  } else if (config.provider === "google" && config.googleServiceAccount && config.googleFolderId) {
    try {
      const client = getGoogleDriveClient(config.googleServiceAccount);
      await writeGoogleDriveHistory(client, config.googleFolderId, csvStr);
    } catch (err) {
      console.error("Google Drive history sync error:", err);
    }
  }
}

// Delete single record from history (removes from history.csv and logs, keeps physical file)
app.post("/api/history/delete", async (req, res) => {
  const { id, fileName } = req.body as { id?: string; fileName?: string };
  try {
    let logs = readLogs();
    const decodedFile = fileName ? decodeURIComponent(fileName) : undefined;
    
    logs = logs.filter(l => {
      // If we have an ID and it matches, filter it out
      if (id && l.id === id) return false;
      
      // If we have a fileName and it matches (with decoding safety), filter it out
      if (fileName) {
        const logDecoded = decodeURIComponent(l.fileName);
        if (l.fileName === fileName || 
            l.fileName === decodedFile || 
            logDecoded === fileName || 
            logDecoded === decodedFile) {
          return false;
        }
      }
      return true;
    });
    
    writeLogs(logs);
    await syncHistoryCsvFromLogs(logs);
    res.json({ success: true, logs });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Clear all history (resets published status for all images so they can be re-published)
app.post("/api/history/clear", async (req, res) => {
  try {
    writeLogs([]);
    await syncHistoryCsvFromLogs([]);
    res.json({ success: true, logs: [] });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Delete file from LOCAL_IMAGES_DIR and also mark virtual hidden for other providers
app.post("/api/files/delete", async (req, res) => {
  const { fileName } = req.body as { fileName: string };
  try {
    if (!fileName) {
      res.status(400).json({ error: "Не указано имя файла" });
      return;
    }

    // 1. Физическое удаление файла с диска
    ensureDirs();
    const cleanName = path.basename(fileName);
    const filePath = path.join(LOCAL_IMAGES_DIR, cleanName);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (err) {
        console.error("Failed to delete local file:", filePath, err);
      }
    } else {
      const decodedPath = path.join(LOCAL_IMAGES_DIR, path.basename(decodeURIComponent(fileName)));
      if (fs.existsSync(decodedPath)) {
        try {
          fs.unlinkSync(decodedPath);
        } catch (err) {
          console.error("Failed to delete decoded local file:", decodedPath, err);
        }
      }
    }

    // 2. Виртуальное скрытие (в качестве дополнительной меры и для других провайдеров)
    const config = readConfig();
    const hiddenFiles = config.hiddenFiles || [];
    if (!hiddenFiles.includes(fileName)) {
      hiddenFiles.push(fileName);
    }
    const decoded = decodeURIComponent(fileName);
    if (!hiddenFiles.includes(decoded)) {
      hiddenFiles.push(decoded);
    }
    config.hiddenFiles = hiddenFiles;
    writeConfig(config);

    // 3. ПУБЛИКАЦИОННУЮ ИСТОРИЮ (logs.json и history.csv) МЫ НЕ ТРОГАЕМ.
    // Это оставляет записи о публикации в общей таблице истории на фронтенде.

    let files = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => !f.toLowerCase().endsWith('.csv'));
    files = files.filter(f => !hiddenFiles.includes(f));
    res.json({ success: true, files: files.map(f => ({ name: f, id: f })) });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Delete multiple files in batch
app.post("/api/files/delete-batch", async (req, res) => {
  const { fileNames } = req.body as { fileNames: string[] };
  try {
    if (!Array.isArray(fileNames) || fileNames.length === 0) {
      res.status(400).json({ error: "Не переданы имена файлов" });
      return;
    }
    ensureDirs();
    const config = readConfig();
    const hiddenFiles = config.hiddenFiles || [];

    for (const fileName of fileNames) {
      const cleanName = path.basename(fileName);
      const filePath = path.join(LOCAL_IMAGES_DIR, cleanName);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (e) {}
      } else {
        const decodedPath = path.join(LOCAL_IMAGES_DIR, path.basename(decodeURIComponent(fileName)));
        if (fs.existsSync(decodedPath)) {
          try { fs.unlinkSync(decodedPath); } catch (e) {}
        }
      }

      if (!hiddenFiles.includes(fileName)) hiddenFiles.push(fileName);
      const decoded = decodeURIComponent(fileName);
      if (!hiddenFiles.includes(decoded)) hiddenFiles.push(decoded);
    }

    config.hiddenFiles = hiddenFiles;
    writeConfig(config);

    let files = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => !f.toLowerCase().endsWith('.csv'));
    files = files.filter(f => !hiddenFiles.includes(f));
    res.json({ success: true, files: files.map(f => ({ name: f, id: f })) });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Reset publication status for multiple files in batch
app.post("/api/history/delete-batch", async (req, res) => {
  const { fileNames } = req.body as { fileNames: string[] };
  try {
    if (!Array.isArray(fileNames) || fileNames.length === 0) {
      res.status(400).json({ error: "Не переданы имена файлов" });
      return;
    }
    let logs = readLogs();
    const nameSet = new Set(fileNames.flatMap(f => [f, decodeURIComponent(f)]));

    logs = logs.filter(l => {
      const logDecoded = decodeURIComponent(l.fileName);
      return !nameSet.has(l.fileName) && !nameSet.has(logDecoded);
    });

    writeLogs(logs);
    await syncHistoryCsvFromLogs(logs);
    res.json({ success: true, logs });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Clear all local files physically and also add to virtual hidden list
app.post("/api/files/clear", async (req, res) => {
  try {
    const config = readConfig();
    const hiddenFiles = config.hiddenFiles || [];
    
    ensureDirs();
    const files = fs.readdirSync(LOCAL_IMAGES_DIR).filter(f => !f.toLowerCase().endsWith('.csv'));
    for (const file of files) {
      // Физически удаляем файл
      const filePath = path.join(LOCAL_IMAGES_DIR, file);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (err) {
          console.error("Failed to delete file on clear:", filePath, err);
        }
      }
      
      // Добавляем в список скрытых
      if (!hiddenFiles.includes(file)) {
        hiddenFiles.push(file);
      }
      const decoded = decodeURIComponent(file);
      if (!hiddenFiles.includes(decoded)) {
        hiddenFiles.push(decoded);
      }
    }
    
    config.hiddenFiles = hiddenFiles;
    writeConfig(config);
    res.json({ success: true, files: [] });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Immediately publish a scheduled post
app.post("/api/scheduled/publish-now", async (req, res) => {
  const { id } = req.body as { id: string };
  try {
    const config = readConfig();
    const logs = readLogs();
    const entry = logs.find(l => l.id === id && l.status === "scheduled");
    if (!entry) {
      res.status(404).json({ error: "Отложенный пост не найден или уже опубликован" });
      return;
    }
    const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host) as string;
    const protocol = (req.headers['x-forwarded-proto'] || req.protocol || 'https') as string;
    const reqHost = hostHeader ? `${protocol.split(',')[0]}://${hostHeader.split(',')[0]}` : undefined;

    await executeScheduledPost(entry, config, reqHost);
    res.json({ success: true, logs: readLogs() });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Cancel a scheduled post
app.post("/api/scheduled/cancel", (req, res) => {
  const { id } = req.body as { id: string };
  try {
    const logs = readLogs();
    const idx = logs.findIndex(l => l.id === id && l.status === "scheduled");
    if (idx !== -1) {
      logs[idx].status = "cancelled";
      writeLogs(logs);
    }
    res.json({ success: true, logs: readLogs() });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Generate Preview (describe specific image with Gemini)
app.post("/api/generate-preview", async (req, res) => {
  const { config, fileName, fileId } = req.body as { config: AppConfig; fileName: string; fileId?: string };
  try {
    let imageBuffer: Buffer;
    let mimeType: string;
    
    if (config.provider === "google") {
      if (!fileId) throw new Error("Google File ID missing");
      const client = getGoogleDriveClient(config.googleServiceAccount);
      const download = await downloadGoogleDriveFile(client, fileId);
      imageBuffer = download.buffer;
      mimeType = download.mimeType;
    } else if (config.provider === "yandex") {
      const pathString = config.yandexPath.endsWith("/") ? `${config.yandexPath}${fileName}` : `${config.yandexPath}/${fileName}`;
      const download = await downloadYandexDiskFile(config.yandexToken, pathString);
      imageBuffer = download.buffer;
      mimeType = download.mimeType;
    } else {
      const filePath = path.join(LOCAL_IMAGES_DIR, fileName);
      imageBuffer = fs.readFileSync(filePath);
      mimeType = fileName.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(fileName).substring(1) === 'jpg' ? 'jpeg' : path.extname(fileName).substring(1)}`;
    }
    
    // Convert SVG to PNG on the fly if needed
    const convertedImage = await convertSvgToPngIfNeeded(imageBuffer, mimeType || fileName);
    imageBuffer = convertedImage.buffer;
    mimeType = convertedImage.mimeType;
    
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } }
    });
    
    let promptText = config.geminiPrompt || "Напиши интересный и вовлекающий пост для Telegram-канала на основе этой картинки. Используй эмодзи и подходящие хэштеги.";
    promptText += "\n\nСТРОГОЕ ТРЕБОВАНИЕ: Выдавай ТОЛЬКО готовый чистый текст поста. Категорически запрещено добавлять какие-либо вводные фразы ('Вот пост:', 'Пост для канала:', 'Текст сформирован' и т.п.), комментарии или пояснения.";

    if (config.useCustomEmoji && config.customEmojiList && config.customEmojiList.length > 0) {
      const validEmojis = config.customEmojiList.filter(e => e.id && e.id.trim());
      if (validEmojis.length > 0) {
        const emojiListStr = validEmojis.map(e => `${e.label} (ID: ${e.id.trim()})`).join(", ");
        promptText += `\n\nВАЖНО: Органично добавляй в текст поста премиум эмодзи Telegram, оформляя их строго как HTML-тег: <tg-emoji emoji-id="ID_ЭМОДЗИ">СИМВОЛ</tg-emoji>.\nДоступные ID премиум-эмодзи: ${emojiListStr}.\nПример применения: <tg-emoji emoji-id="5368324170671202286">🔥</tg-emoji>`;
      }
    }
    
    const finalCaption = await generateGeminiCaptionWithFallback(ai, imageBuffer, mimeType, promptText, fileName);
    res.json({ success: true, caption: finalCaption || "Без описания" });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Export history as JSON or CSV
app.get("/api/history/export", (req, res) => {
  const format = (req.query.format as string) || "json";
  const logs = readLogs();

  if (format === "csv") {
    let csvStr = '"Date","FileName","Source","Destination","Status","MessageId","PostUrl","Caption"\n';
    logs.forEach((log) => {
      const cleanCap = (log.caption || "").replace(/"/g, '""').replace(/\n/g, ' ');
      const msgId = log.telegramMessageId || log.instagramMediaId || "";
      const url = log.postUrl || "";
      csvStr += `"${log.publishedAt}","${log.fileName}","${log.source}","${log.destination || "telegram"}","${log.status}","${msgId}","${url}","${cleanCap}"\n`;
    });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="history.csv"');
    res.send(csvStr);
  } else {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="history.json"');
    res.send(JSON.stringify(logs, null, 2));
  }
});

// Import history from uploaded JSON or CSV file
app.post("/api/history/import", async (req, res) => {
  try {
    const { format, content, mode } = req.body as { format: "json" | "csv"; content: string; mode?: "merge" | "replace" };
    if (!content) {
      res.status(400).json({ error: "Отсутствует содержимое файла истории" });
      return;
    }

    let importedLogs: LogEntry[] = [];

    if (format === "json") {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        importedLogs = parsed.map((item: any, idx: number) => ({
          id: item.id || `imp-${Date.now()}-${idx}`,
          fileName: item.fileName || item.filename || "unknown",
          source: item.source || "local",
          publishedAt: item.publishedAt || item.date || new Date().toISOString(),
          telegramMessageId: item.telegramMessageId,
          instagramMediaId: item.instagramMediaId,
          destination: item.destination || "telegram",
          status: item.status || "success",
          caption: item.caption || "",
          postUrl: item.postUrl,
          error: item.error
        }));
      } else {
        throw new Error("Файл JSON должен содержать массив записей истории");
      }
    } else if (format === "csv") {
      const lines = content.split("\n").filter(l => l.trim().length > 0);
      const isHeader = lines[0].toLowerCase().includes("filename") || lines[0].toLowerCase().includes("date");
      const dataLines = isHeader ? lines.slice(1) : lines;

      importedLogs = dataLines.map((line, idx): LogEntry | null => {
        const parts = line.split('","');
        const cleanParts = parts.map(p => p.replace(/^"|"$/g, "").trim());
        if (cleanParts.length >= 2) {
          // Detect column count to support old and new CSV format
          const hasUrlCol = cleanParts.length >= 8;
          return {
            id: `imp-csv-${Date.now()}-${idx}`,
            publishedAt: cleanParts[0] || new Date().toISOString(),
            fileName: cleanParts[1],
            source: (cleanParts[2] as any) || "local",
            destination: (cleanParts[3] as any) || "telegram",
            status: (cleanParts[4] as any) || "success",
            telegramMessageId: cleanParts[5] ? parseInt(cleanParts[5]) || undefined : undefined,
            postUrl: hasUrlCol ? cleanParts[6] || undefined : undefined,
            caption: hasUrlCol ? cleanParts[7] || "" : cleanParts[6] || ""
          };
        }
        return null;
      }).filter((item): item is LogEntry => item !== null);
    }

    const currentLogs = readLogs();
    let finalLogs: LogEntry[] = [];

    if (mode === "replace") {
      finalLogs = importedLogs;
    } else {
      // Merge by unique fileName + publishedAt
      const existingKeys = new Set(currentLogs.map(l => `${l.fileName}_${l.publishedAt}`));
      const newEntries = importedLogs.filter(l => !existingKeys.has(`${l.fileName}_${l.publishedAt}`));
      finalLogs = [...newEntries, ...currentLogs];
    }

    writeLogs(finalLogs);

    // Also sync local history.csv
    let csvStr = '"Date","FileName","Caption"\n';
    finalLogs.forEach(l => {
      const cleanCap = (l.caption || "").replace(/"/g, '""').replace(/\n/g, ' ');
      csvStr += `"${l.publishedAt}","${l.fileName}","${cleanCap}"\n`;
    });
    fs.writeFileSync(path.join(LOCAL_IMAGES_DIR, "history.csv"), csvStr, "utf-8");

    // Also sync to cloud if configured
    const config = readConfig();
    if (config.provider === "yandex" && config.yandexToken && config.yandexPath) {
      writeYandexDiskHistory(config.yandexToken, config.yandexPath, csvStr).catch(err => console.error("Cloud history sync failed:", err));
    } else if (config.provider === "google" && config.googleServiceAccount && config.googleFolderId) {
      const client = getGoogleDriveClient(config.googleServiceAccount);
      writeGoogleDriveHistory(client, config.googleFolderId, csvStr).catch(err => console.error("Cloud history sync failed:", err));
    }

    res.json({ success: true, count: importedLogs.length, total: finalLogs.length, logs: finalLogs });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Clear history
app.post("/api/history/clear", async (req, res) => {
  try {
    writeLogs([]);
    const csvPath = path.join(LOCAL_IMAGES_DIR, "history.csv");
    if (fs.existsSync(csvPath)) {
      fs.writeFileSync(csvPath, '"Date","FileName","Caption"\n', "utf-8");
    }

    const config = readConfig();
    if (config.provider === "yandex" && config.yandexToken && config.yandexPath) {
      writeYandexDiskHistory(config.yandexToken, config.yandexPath, '"Date","FileName","Caption"\n').catch(() => {});
    } else if (config.provider === "google" && config.googleServiceAccount && config.googleFolderId) {
      const client = getGoogleDriveClient(config.googleServiceAccount);
      writeGoogleDriveHistory(client, config.googleFolderId, '"Date","FileName","Caption"\n').catch(() => {});
    }

    res.json({ success: true, logs: [] });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Full Profile Export (Config + History in 1 JSON file)
app.get("/api/profile/export", (req, res) => {
  try {
    const config = readConfig();
    const logs = readLogs();
    const fullProfile = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      config,
      logs
    };
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="autopost_profile_backup.json"');
    res.send(JSON.stringify(fullProfile, null, 2));
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Full Profile Import (Config + History)
app.post("/api/profile/import", (req, res) => {
  try {
    const { config: newConfig, logs: newLogs } = req.body as { config?: AppConfig; logs?: LogEntry[] };
    if (!newConfig && !newLogs) {
      res.status(400).json({ error: "Файл профиля должен содержать настройки (config) и/или историю (logs)" });
      return;
    }

    if (newConfig) {
      writeConfig(newConfig);
      // Restart interval scheduler
      startScheduler();
    }

    if (newLogs && Array.isArray(newLogs)) {
      writeLogs(newLogs);
    }

    res.json({
      success: true,
      config: readConfig(),
      logs: readLogs()
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message || String(e) });
  }
});

// Global Express error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandled Express Error:", err);
  if (!res.headersSent) {
    res.status(500).json({ error: err?.message || String(err) || "Internal Server Error" });
  }
});

// Vite Middleware & Static Server Ingress setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
