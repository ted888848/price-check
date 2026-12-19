import IPC from "@/ipc";
import { secondCurrency } from ".";
import { loadLeagues } from "./league";
export let leagues: string[] = [];
export let APIitems: ParsedAPIitems = {} as ParsedAPIitems;
export let heistReward: HeistReward[] = [];
export let APImods: ParsedAPIMods = {} as ParsedAPIMods;
export let APIStatic: Static[] = [];
export let currencyImageUrl: Static[] = [];
export let divineImage = "";
export let chaosOrExImage = "";
export let itemNameTranslation: ItemTranslation[] = [];
export async function loadAPIData(poeVersion?: POEVersion) {
  if (!poeVersion) {
    const config = window.ipc.sendSync(IPC.GET_CONFIG);
    poeVersion = config.poeVersion;
  }
  await Promise.allSettled([
    window.store.get("Leagues", poeVersion),
    window.store.get("APIitems", poeVersion),
    window.store.get("heistReward", poeVersion),
    window.store.get("APIStatic", poeVersion),
    window.store.get("APImods", poeVersion),
    window.store.get("currencyImageUrl", poeVersion),
    window.store.get("itemNameTranslation", poeVersion),
  ]).then((results) => {
    leagues = (results[0].status === "fulfilled" ? results[0].value : []) as string[];
    APIitems = (results[1].status === "fulfilled" ? results[1].value : []) as ParsedAPIitems;
    heistReward = (results[2].status === "fulfilled" ? results[2].value : []) as HeistReward[];
    APIStatic = (results[3].status === "fulfilled" ? results[3].value : []) as Static[];
    APImods = (results[4].status === "fulfilled" ? results[4].value : []) as ParsedAPIMods;
    currencyImageUrl = (results[5].status === "fulfilled" ? results[5].value : []) as Static[];
    itemNameTranslation = (results[6].status === "fulfilled" ? results[6].value : []) as ItemTranslation[];
  });
  divineImage = import.meta.env.VITE_POE_URL_BASE + currencyImageUrl?.find((ele) => ele.id === "divine")?.image;
  chaosOrExImage = import.meta.env.VITE_POE_URL_BASE + currencyImageUrl?.find((ele) => ele.id === secondCurrency)?.image;
  loadLeagues();
}

export function getCurrencyImage(currency: string) {
  const image = currencyImageUrl.find((ele) => ele.id === currency)?.image;
  return image ? `${import.meta.env.VITE_POE_URL_BASE}${image}` : "";
}
