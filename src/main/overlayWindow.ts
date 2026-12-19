import { join } from "path";
import { BrowserWindow, ipcMain, nativeImage, shell } from "electron";
import { OverlayController, OVERLAY_WINDOW_OPTS } from "electron-overlay-window";
import { match } from "ts-pattern";
import IPC from "@/ipc";
import SextantOrb128 from "../assets/SextantOrb128.ico?asset";
import { config } from "./config";
import { PoeWindow } from "./POEWindow";
export let win: BrowserWindow;
let isOverlayOpen: boolean;
let ocrMouseRestoreTimer: NodeJS.Timeout | undefined;
let ocrMousePassthrough = false;
export async function createWindow() {
  win = new BrowserWindow({
    width: 800,
    height: 600,
    ...OVERLAY_WINDOW_OPTS,
    icon: nativeImage.createFromPath(SextantOrb128),
    webPreferences: {
      contextIsolation: true,
      webSecurity: false,
      webviewTag: true,
      preload: join(__dirname, "../preload/index.js"),
    },
  });
  if (process.env.ELECTRON_RENDERER_URL) {
    await win.loadURL(process.env.ELECTRON_RENDERER_URL);
    win.webContents.openDevTools({
      mode: "detach",
      activate: false,
    });
  } else {
    await win.loadFile(join(__dirname, "../renderer/index.html"));
  }
  ipcMain.on(IPC.FORCE_POE, () => {
    forcePOE();
  });
  const poeWindowName = "Path of Exile" + (config.poeVersion === "2" ? " 2" : "");
  PoeWindow.attach(win, poeWindowName);
  PoeWindow.on("poeActiveChange", handlePoeActive);
  win.webContents.on("before-input-event", handleBIEvent);
  win.webContents.on("did-attach-webview", (_, webviewWebContent) => {
    webviewWebContent.on("before-input-event", handleBIEvent);
  });
  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return {
      action: "deny",
    };
  });
}

function handlePoeActive(isActive: boolean) {
  if (isOverlayOpen) forceOverlay();
  else if (isActive) {
    win.webContents.send(IPC.POE_ACTIVE);
  }
}
function handleBIEvent(event: Electron.Event, input: Electron.Input) {
  if (input.type !== "keyDown") return;
  let { code } = input;
  const { control, alt, shift } = input;
  if (code.indexOf("Key") !== -1) code = code.substring(code.indexOf("Key") + 3);
  if (control && !alt && !shift) code = "Ctrl+" + code;

  match(code).with("Ctrl+W", "Escape", () => {
    event.preventDefault();
    process.nextTick(() => {
      forcePOE();
    });
  });
}

export function toggleOverlay() {
  win.webContents.send(IPC.OVERLAY_SHOW);
  forceOverlay();
}

export function togglePriceCheck(clip: string | null = null, prev: boolean = false) {
  win.webContents.send(IPC.PRICE_CHECK_SHOW, clip, PoeWindow.priceCheckPos, prev);
  forceOverlay();
}
export function forceOverlay() {
  clearOcrMouseRestoreTimer();
  ocrMousePassthrough = false;
  win.setIgnoreMouseEvents(false);
  isOverlayOpen = true;
  PoeWindow.isActive = false;
  OverlayController.activateOverlay();
}
export function forcePOE() {
  clearOcrMouseRestoreTimer();
  ocrMousePassthrough = false;
  win.setIgnoreMouseEvents(false);
  isOverlayOpen = false;
  PoeWindow.isActive = true;
  OverlayController.focusTarget();
}

export function showOcrResults(results: OcrResult[]) {
  if (!win || win.isDestroyed()) return;
  const displayDurationMs = getOcrDisplayDurationMs();
  win.webContents.send(IPC.OCR_RESULT, results, displayDurationMs);
  win.setIgnoreMouseEvents(true, { forward: true });
  ocrMousePassthrough = true;
  clearOcrMouseRestoreTimer();
  ocrMouseRestoreTimer = setTimeout(() => {
    ocrMouseRestoreTimer = undefined;
    restoreOcrMouseEvents();
  }, displayDurationMs + 500);
}

export function showOcrError(message: string) {
  if (!win || win.isDestroyed()) return;
  const displayDurationMs = getOcrDisplayDurationMs();
  win.webContents.send(IPC.OCR_ERROR, message, displayDurationMs);
  win.setIgnoreMouseEvents(true, { forward: true });
  ocrMousePassthrough = true;
  clearOcrMouseRestoreTimer();
  ocrMouseRestoreTimer = setTimeout(() => {
    ocrMouseRestoreTimer = undefined;
    restoreOcrMouseEvents();
  }, displayDurationMs + 500);
}

function getOcrDisplayDurationMs() {
  const duration = config?.ocrDisplayDuration;
  const seconds = typeof duration === "number" && Number.isFinite(duration) ? Math.min(60, Math.max(0.5, duration)) : 7.5;
  return seconds * 1_000;
}

function restoreOcrMouseEvents() {
  if (ocrMouseRestoreTimer || !ocrMousePassthrough || !isOverlayOpen || !win || win.isDestroyed()) return;
  win.setIgnoreMouseEvents(false);
  ocrMousePassthrough = false;
}

function clearOcrMouseRestoreTimer() {
  if (ocrMouseRestoreTimer) clearTimeout(ocrMouseRestoreTimer);
  ocrMouseRestoreTimer = undefined;
}
