import { queryOptions } from "@tanstack/vue-query";
import axios from "axios";
import { leagueSelectRef, poeVersion, type DivineCurrencyRates } from ".";
import { APIStatic } from "./APIdata";
const baseUrl = `${import.meta.env.VITE_MARKET_API_URL}/currency-exchange${poeVersion === "2" ? "/poe2" : ""}`;
let lastMarketData: TCurrencyMarket | null = null;
export interface TCurrencyMarket {
  [league: string]: {
    [item: string]: TMarketItemRate;
  };
}

export interface TMarketQuoteRate {
  amount: number | null;
  timestamp: number | null;
  volume_traded: number | null;
  quote_volume_traded: number | null;
}

export interface TMarketItemRate {
  chaos?: TMarketQuoteRate;
  exalted?: TMarketQuoteRate;
  divine?: TMarketQuoteRate;
}

export function toDivineAmount(amount: number, currency: string, rates: DivineCurrencyRates, chaosToExaltedRate?: number | null) {
  if (currency === "divine") return amount;
  if (currency !== "chaos" && currency !== "exalted") return null;
  if (
    currency === "chaos" &&
    typeof chaosToExaltedRate === "number" &&
    Number.isFinite(chaosToExaltedRate) &&
    chaosToExaltedRate > 0 &&
    typeof rates.exalted === "number" &&
    rates.exalted > 0
  ) {
    return (amount * chaosToExaltedRate) / rates.exalted;
  }
  const rate = currency === "chaos" ? rates.chaos : rates.exalted;
  return typeof rate === "number" && rate > 0 ? amount / rate : null;
}

export async function getLatestMarketData() {
  try {
    const data = await axios.get<TCurrencyMarket>(baseUrl).then((res) => res.data);
    lastMarketData = data;
    return data;
  } catch (error) {
    if (lastMarketData) {
      return lastMarketData;
    }
    throw error;
  }
}

export const marketQueryOption = queryOptions({
  queryKey: ["market-data"],
  queryFn: async () => getLatestMarketData(),
  refetchOnWindowFocus: false,
  refetchOnReconnect: true,
  refetchInterval: 60 * 10 * 1000 + 5000,
  refetchIntervalInBackground: true,
  staleTime: 60 * 10 * 1000,
  retryDelay: 5000,
  retry: 3,
});

export function getMarketPrice(itemParsed: Pick<ParsedItem, "itemID" | "baseType">, marketData: TCurrencyMarket) {
  const marketDataLeague = marketData[leagueSelectRef.value];
  if (!marketDataLeague) return null;
  const itemId = APIStatic.find((i) => i.id === itemParsed.itemID)?.id ?? "";
  if (!itemId && !itemParsed.baseType) return null;
  const marketItem = marketDataLeague[itemParsed.baseType] ?? marketDataLeague[itemId];
  if (!marketItem) return null;
  return marketItem;
}
