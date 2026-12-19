import { globalShortcut, ipcMain } from "electron";
import { uIOhook, UiohookKey } from "uiohook-napi";
import IPC from "@/ipc";
import { getClipboard, withTemporaryClipboardText } from "./clipboard";
import { config } from "./config";
import { runOcr } from "./ocr";
import { showOcrError, toggleOverlay, togglePriceCheck } from "./overlayWindow";
import { PoeWindow } from "./POEWindow";
export function setupShortcut() {
  if (PoeWindow.isActive) {
    registerShortcut();
  }
  PoeWindow.on("poeActiveChange", (isActive) => {
    process.nextTick(() => {
      if (PoeWindow.isActive === isActive) {
        if (isActive) registerShortcut();
        else unRegisterShortcut();
      }
    });
  });
}

export function registerShortcut() {
  globalShortcut.register(config.priceCheckHotkey, () => {
    getClipboard()
      .then((clip) => togglePriceCheck(clip))
      .catch((err) => console.error(err));
    uIOhook.keyTap(UiohookKey.C, [UiohookKey.Ctrl]);
  });
  globalShortcut.register(config.settingHotkey, () => {
    toggleOverlay();
  });
  if (config.prevPriceCheckHotkey) {
    globalShortcut.register(config.prevPriceCheckHotkey, () => {
      togglePriceCheck(null, true);
    });
  }
  const ocrRegion = config.ocrRegion;
  if (config.poeVersion === "2" && ocrRegion && config.ocrHotkey) {
    globalShortcut.register(config.ocrHotkey, () => {
      runOcr(ocrRegion).catch((error: unknown) => {
        console.error("[OCR]", error);
        showOcrError(error instanceof Error ? error.message : String(error));
      });
    });
  }
  config.shortcuts.forEach((shortcut) => {
    if (!shortcut.hotkey.length) return;
    let typeText = "";
    let moveToFront = false;
    let lastMsg = false;
    if (shortcut.outputText.startsWith("@last")) {
      lastMsg = true;
      typeText = shortcut.outputText.substring(5).trim();
    } else if (shortcut.outputText.endsWith("@last")) {
      lastMsg = true;
      moveToFront = true;
      typeText = shortcut.outputText.substring(0, shortcut.outputText.length - 5);
    } else if (shortcut.outputText.includes("@char")) {
      typeText = shortcut.outputText.replace("@char", config.characterName);
    } else {
      typeText = shortcut.outputText;
    }
    globalShortcut.register(shortcut.hotkey, () => pasteTextToChat(typeText, lastMsg, moveToFront));
  });
}
export function unRegisterShortcut() {
  globalShortcut.unregisterAll();
}

function pasteTextToChat(text: string, lastMsg?: boolean, moveToFront?: boolean) {
  withTemporaryClipboardText(text, () => {
    if (lastMsg) {
      uIOhook.keyTap(UiohookKey.Enter, [UiohookKey.Ctrl]);
    } else {
      uIOhook.keyTap(UiohookKey.Enter);
    }

    if (moveToFront) {
      uIOhook.keyTap(UiohookKey.Home);
      uIOhook.keyTap(UiohookKey.Delete);
    } else if (/^[#%$&/]/.test(text)) {
      uIOhook.keyTap(UiohookKey.A, [UiohookKey.Ctrl]);
    }
    uIOhook.keyTap(UiohookKey.V, [UiohookKey.Ctrl]);
    uIOhook.keyTap(UiohookKey.Enter);
    //return to latest message
    // uIOhook.keyTap(UiohookKey.Enter)
    // uIOhook.keyTap(UiohookKey.ArrowUp)
    // uIOhook.keyTap(UiohookKey.ArrowUp)
    // uIOhook.keyTap(UiohookKey.Escape)
  });
}

ipcMain.on(IPC.SET_SEARCH_REGEX, (_, regex: string) => {
  withTemporaryClipboardText(regex, () => {
    uIOhook.keyTap(UiohookKey.F, [UiohookKey.Ctrl]);
    uIOhook.keyTap(UiohookKey.V, [UiohookKey.Ctrl]);
  });
});
