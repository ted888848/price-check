import { ref } from "vue";
import IPC from "@/ipc";
export const poeVersion = window.ipc.sendSync(IPC.GET_CONFIG).poeVersion;
export const isPOE2 = poeVersion === "2";
export type DivineCurrencyRates = Partial<Record<SecondaryCurrency, number>>;
export const secondCurrencies: SecondaryCurrency[] = poeVersion === "2" ? ["exalted", "chaos"] : ["chaos"];
export const secondCurrency = secondCurrencies[0];
export const tradeUrl = poeVersion === "2" ? "trade2" : "trade";

export const leagueSelectRef = ref<string>("");
