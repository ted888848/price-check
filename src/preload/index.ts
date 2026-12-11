import { contextBridge, ipcRenderer } from "electron";
import type { IpcArgs, IPCListener, IpcReturn } from "@/ipc";
import type { Channel } from "@/ipc";
import { storeChannel } from "@/ipc/store";
export const ipc = {
  send<C extends Channel>(channel: C, ...args: IpcArgs<C>): void {
    return ipcRenderer.send(channel, ...args);
  },
  sendSync<C extends Channel>(channel: C, ...args: IpcArgs<C>): IpcReturn<C> {
    return ipcRenderer.sendSync(channel, ...args);
  },
  invoke<C extends Channel>(channel: C, ...args: IpcArgs<C>): Promise<IpcReturn<C>> {
    return ipcRenderer.invoke(channel, ...args);
  },
  on<C extends Channel>(channel: C, listener: IPCListener<C>) {
    return ipcRenderer.on(channel, listener);
  },
  removeListener<C extends Channel>(channel: C, listener: IPCListener<C>) {
    return ipcRenderer.removeListener(channel, listener);
  },
};
contextBridge.exposeInMainWorld("ipc", ipc);

export const store = {
  get(key: string, poeVersion: POEVersion = "1"): Promise<unknown> {
    return ipcRenderer.invoke(storeChannel.get, key, poeVersion);
  },
};
contextBridge.exposeInMainWorld("store", store);

export const proxyServer = {
  getPort(): number {
    return ipcRenderer.sendSync("getProxyPort" satisfies Channel);
  },
};
contextBridge.exposeInMainWorld("proxyServer", proxyServer);

ipcRenderer.setMaxListeners(15);
