import { ipcMain, session } from "electron";
import Store, { Schema } from "electron-store";
import IPC from "@/ipc";
import { win } from "./overlayWindow";
import { registerShortcut, unRegisterShortcut } from "./shortcuts";
const defaultStore: Config = {
  characterName: "",
  searchExchangePrefer: "divine&(C or Ex)",
  POESESSID: "",
  searchTwoWeekOffline: false,
  priceCheckHotkey: "Ctrl+D",
  settingHotkey: "Ctrl+F2",
  shortcuts: [
    {
      hotkey: "F2",
      type: "type-in-chat",
      outputText: "/invite @last",
    },
    {
      hotkey: "F3",
      type: "type-in-chat",
      outputText: "%TY",
    },
    {
      hotkey: "F4",
      type: "type-in-chat",
      outputText: "/leave",
    },
    {
      hotkey: "F5",
      type: "type-in-chat",
      outputText: "/hideout",
    },
  ],
  league: "",
  poeVersion: "1",
  searchOnlineType: "online",
  prevPriceCheckHotkey: "Shift+Ctrl+D",
  autoSearchStackableItems: true,
  widgets: [],
};
const storeSchema: Schema<Config> = {
  characterName: {
    type: "string",
  },
  searchExchangePrefer: {
    type: "string",
  },
  POESESSID: {
    type: "string",
  },
  priceCheckHotkey: {
    type: "string",
  },
  settingHotkey: {
    type: "string",
  },
  shortcuts: {
    type: "array",
    items: {
      type: "object",
      properties: {
        hotkey: {
          type: "string",
        },
        outputText: {
          type: "string",
        },
      },
    },
  },
  league: {
    type: "string",
  },
  poeVersion: {
    type: "string",
  },
  searchOnlineType: {
    type: "string",
  },
  prevPriceCheckHotkey: {
    type: "string",
  },
  autoSearchStackableItems: {
    type: "boolean",
  },
  widgets: {
    type: "array",
    items: {
      type: "object",
    },
  },
  enableAutoEnableUniqueMods: {
    type: "boolean",
  },
};
export const store = new Store({
  name: "appConfig",
  defaults: defaultStore,
  schema: storeSchema,
});
export let config: Config;
export function setupConfig() {
  config = store.store;
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  //@ts-ignore
  if (config.searchExchangePrefer === "divine&chaos") {
    config.searchExchangePrefer = "divine&(C or Ex)";
    store.store = config;
  }
  if (config.searchTwoWeekOffline === true && !config.searchOnlineType) {
    config.searchOnlineType = "1week";
    delete (config as any).searchTwoWeekOffline;
    store.store = config;
  }
  ipcMain.on(IPC.SET_CONFIG, (_e, configData: string) => {
    updateConfig(JSON.parse(configData));
  });
  ipcMain.on(IPC.GET_CONFIG, (e) => {
    e.returnValue = config;
  });
  ipcMain.on(IPC.UPDATE_CONFIG, (_e, newConfigStr: string) => {
    // const prevSetVersion = store.store.poeVersion
    try {
      const newConfig = JSON.parse(newConfigStr) as Partial<Config>;
      updateConfig(newConfig);
    } catch (e) {
      console.error(e);
    }
    // if (prevSetVersion !== config.poeVersion) {
    //   app.relaunch()
    //   app.quit()
    // }
  });
  setCookie();
}
export function updateConfig(newConfig: Partial<Config>) {
  store.store = { ...store.store, ...newConfig };
  config = store.store;
  unRegisterShortcut();
  registerShortcut();
  setCookie();
  win.webContents.send(IPC.UPDATE_CONFIG, JSON.stringify(config));
}
function setCookie() {
  if (config.POESESSID) {
    // session.defaultSession.cookies.set({
    //   url: import.meta.env.VITE_POE_URL_BASE,
    //   name: "POESESSID",
    //   value: config.POESESSID,
    //   path: "/",
    //   httpOnly: true,
    //   secure: true,
    //   sameSite: "lax",
    //   domain: "pathofexile.tw",
    // });
    session.fromPartition("persist:poe-trade").cookies.set({
      url: import.meta.env.VITE_POE_URL_BASE,
      name: "POESESSID",
      value: config.POESESSID,
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      domain: "pathofexile.tw",
    });
  }
}
