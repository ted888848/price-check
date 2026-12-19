"use strict";
import { app, dialog, ipcMain, session } from "electron";
import IPC from "@/ipc";
import { checkForUpdate } from "./autoUpdate";
import { setupConfig } from "./config";
import { createWindow } from "./overlayWindow";
import { getPOEApiData } from "./setupAPI";
import { setupShortcut } from "./shortcuts";
import { getTraditionalChineseOcrSupport, installTraditionalChineseOcr, setupOcr } from "./ocr";
import { setupTray } from "./tray";
import "./proxyServer";
const isDevelopment = process.env.NODE_ENV !== "production";

process.on("uncaughtException", (error) => {
  console.error("[uncaughtException]", error);
});

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});

if (process.platform === "win32") app.setAppUserModelId("com.electron.price-check");

app.disableHardwareAcceleration();
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

const openApiDataErrorDialog = (error: any) => {
  const detailMessage = error instanceof Error ? (error?.stack ?? error.message) : error;
  dialog.showMessageBox({
    title: "讀取API資料錯誤",
    message: "請稍後重新讀取API資料",
    detail: detailMessage,
    type: "error",
  });
};

app.on("ready", async () => {
  if ((await session.defaultSession?.getCacheSize()) >>> 20 >= 30) {
    //大於30MB
    session.defaultSession.clearCache().catch((err) => console.error(err));
    session.defaultSession.clearCodeCaches({}).catch((err) => console.error(err));
  }
  setupConfig();
  setupOcr();
  ipcMain.handle(IPC.GET_OCR_LANGUAGE_SUPPORT, () => getTraditionalChineseOcrSupport());
  ipcMain.handle(IPC.INSTALL_OCR_LANGUAGE, () => installTraditionalChineseOcr());
  setupTray();
  await checkForUpdate();
  try {
    await getPOEApiData();
  } catch (error: any) {
    openApiDataErrorDialog(error);
  }
  await createWindow();
  setupShortcut();

  ipcMain.handle(IPC.RELOAD_APIDATA, async () => {
    try {
      await getPOEApiData(true);
      return {
        status: true,
      };
    } catch (error: any) {
      openApiDataErrorDialog(error);
      return {
        status: false,
        error,
      };
    }
  });
});
if (isDevelopment) {
  if (process.platform === "win32") {
    process.on("message", (data) => {
      if (data === "graceful-exit") {
        app.quit();
      }
    });
  } else {
    process.on("SIGTERM", () => {
      app.quit();
    });
  }
}
