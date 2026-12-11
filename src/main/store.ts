import { ipcMain } from "electron";
import Store from "electron-store";
import { storeChannel } from "@/ipc/store";
export const api1DataStore = new Store({
  name: "APIData",
});

export const api2DataStore = new Store({
  name: "API2Data",
});

export function getStore(key: string, poeVersion: POEVersion = "1") {
  const store = poeVersion === "2" ? api2DataStore : api1DataStore;
  return store.get(key);
}

export function setStore(key: string, value: any, poeVersion: POEVersion = "1") {
  const store = poeVersion === "2" ? api2DataStore : api1DataStore;
  return store.set(key, value);
}

ipcMain.handle(storeChannel.get, (_, key: string, poeVersion: POEVersion = "1") => {
  return getStore(key, poeVersion);
});
