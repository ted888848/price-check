<template>
  <OverlayWindow />
  <PriceCheck />
  <OcrResult />
</template>
<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { computed, provide } from "vue";
import { leagueSelectRef, poeVersion, priceCheckRatesKey, secondCurrencies, type DivineCurrencyRates } from "./lib";
import { APIStatic, loadAPIData } from "./lib/APIdata";
import { getMarketPrice, marketQueryOption } from "./lib/market";
import OcrResult from "./view/OcrResult.vue";
import OverlayWindow from "./view/OverlayWindow/OverlayWindow.vue";
import PriceCheck from "./view/PriceCheck/PriceCheck.vue";

loadAPIData();
const { data: marketData } = useQuery(marketQueryOption);
const divineToSecondaryCurrencies = computed<DivineCurrencyRates>(() => {
  if (!leagueSelectRef.value || !marketData.value) return {};
  const divineMarketPrice = getMarketPrice({ itemID: "divine", baseType: "神聖石" } as ParsedItem, marketData.value);
  const rates: DivineCurrencyRates = {};
  for (const currency of secondCurrencies) {
    const rate = divineMarketPrice?.[currency]?.amount;
    if (typeof rate === "number" && Number.isFinite(rate)) rates[currency] = Number(rate.toFixed(0));
  }
  return rates;
});
const chaosToExaltedRate = computed(() => {
  if (poeVersion !== "2" || !leagueSelectRef.value || !marketData.value) return null;
  const chaosBaseType = APIStatic.find((item) => item.id === "chaos")?.text ?? "";
  const chaosMarketPrice = getMarketPrice({ itemID: "chaos", baseType: chaosBaseType } as ParsedItem, marketData.value);
  const rate = chaosMarketPrice?.exalted?.amount;
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
});
provide(priceCheckRatesKey, { divineToSecondaryCurrencies, chaosToExaltedRate });
</script>
