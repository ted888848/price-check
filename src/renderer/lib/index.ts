import { inject, ref, type ComputedRef, type InjectionKey } from "vue";
import IPC from "@/ipc";
export const poeVersion = window.ipc.sendSync(IPC.GET_CONFIG).poeVersion;
export const isPOE2 = poeVersion === "2";
export type DivineCurrencyRates = Partial<Record<SecondaryCurrency, number>>;
export interface PriceCheckRates {
  divineToSecondaryCurrencies: ComputedRef<DivineCurrencyRates>;
  chaosToExaltedRate: ComputedRef<number | null>;
}
export const priceCheckRatesKey: InjectionKey<PriceCheckRates> = Symbol("priceCheckRates");
export const getInjectedPriceCheckRates = (): PriceCheckRates => {
  const priceCheckRates = inject(priceCheckRatesKey);
  if (!priceCheckRates) throw new Error("Price check rates were not provided");
  return priceCheckRates;
};
export const secondCurrencies: SecondaryCurrency[] = poeVersion === "2" ? ["exalted", "chaos"] : ["chaos"];
export const secondCurrency = secondCurrencies[0];
export const tradeUrl = poeVersion === "2" ? "trade2" : "trade";

export const leagueSelectRef = ref<string>("");
