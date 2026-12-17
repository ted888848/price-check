<template>
  <div v-if="marketPrice" class="text-18px center gap-2px my-1 flex-col text-center text-white">
    <div class="text-16px">市場價:</div>
    <MarketPrice
      v-if="marketPrice.divine && marketPrice.divine.amount !== null"
      :amount="marketPrice.divine.amount"
      :timestamp="marketPrice.divine.timestamp"
      :item-image="itemImage"
      :currency-image="divineImage"
      type="divine"
    />
    <MarketPrice
      v-if="marketPrice.exalted && marketPrice.exalted.amount !== null"
      :amount="marketPrice.exalted.amount"
      :timestamp="marketPrice.exalted.timestamp"
      :item-image="itemImage"
      :currency-image="getCurrencyImage('exalted')"
      type="chaosOrEx"
    />
    <MarketPrice
      v-if="marketPrice.chaos && marketPrice.chaos.amount !== null"
      :amount="marketPrice.chaos.amount"
      :timestamp="marketPrice.chaos.timestamp"
      :item-image="itemImage"
      :currency-image="getCurrencyImage('chaos')"
      type="chaosOrEx"
    />
    <div v-for="comparison in marketPriceComparisons" :key="comparison.currency" class="text-sm text-yellow-300">
      D 價折合 {{ marketPriceFormatter(comparison.divineInSecondaryCurrency) }} {{ secondaryCurrencyLabel(comparison.currency) }}/件；
      {{ secondaryCurrencyLabel(comparison.currency) }} 價 {{ marketPriceFormatter(comparison.secondaryCurrency) }}
      {{ secondaryCurrencyLabel(comparison.currency) }}/件，{{ comparison.result }}
    </div>
    <div v-if="exaltedChaosComparison" class="text-sm text-yellow-300">
      Ex 價折合 {{ marketPriceFormatter(exaltedChaosComparison.exaltedInChaos) }} C/件；C 價
      {{ marketPriceFormatter(exaltedChaosComparison.chaosAmount) }} C/件，{{ exaltedChaosComparison.result }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { computed } from "vue";
import { poeVersion, secondCurrencies, type DivineCurrencyRates } from "@/renderer/lib";
import { APIStatic, divineImage, getCurrencyImage } from "@/renderer/lib/APIdata";
import { getMarketPrice, marketQueryOption } from "@/renderer/lib/market";
import MarketPrice from "../../../components/utility/MarketPrice.vue";

const props = defineProps<{
  item: ParsedItem;
  leagueSelect: string;
  divineToSecondaryCurrencies: DivineCurrencyRates;
}>();

const { data: marketData } = useQuery(marketQueryOption);
const itemImage = computed(() => {
  const image = APIStatic.find((ele) => ele.id === props.item.itemID)?.image;
  return image ? `${import.meta.env.VITE_URL_BASE}${image}` : "";
});
const marketPrice = computed(() => {
  return marketData.value ? getMarketPrice(props.item, marketData.value, props.leagueSelect) : null;
});
const marketPriceFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 2 }).format;
const secondaryCurrencyLabel = (currency: SecondaryCurrency) => (currency === "chaos" ? "C" : "Ex");
const marketPriceComparisons = computed(() => {
  const divineAmount = marketPrice.value?.divine?.amount;
  if (typeof divineAmount !== "number") return [];
  return secondCurrencies.flatMap((currency) => {
    const secondaryCurrencyAmount = marketPrice.value?.[currency]?.amount;
    const exchangeRate = props.divineToSecondaryCurrencies[currency];
    if (typeof secondaryCurrencyAmount !== "number" || typeof exchangeRate !== "number" || !Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      return [];
    }

    const divineInSecondaryCurrency = divineAmount * exchangeRate;
    const label = secondaryCurrencyLabel(currency);
    const result =
      divineInSecondaryCurrency === secondaryCurrencyAmount
        ? "同價"
        : divineInSecondaryCurrency < secondaryCurrencyAmount
          ? `D 買、${label} 賣`
          : `${label} 買、D 賣`;
    return [{ currency, divineInSecondaryCurrency, secondaryCurrency: secondaryCurrencyAmount, result }];
  });
});
const exaltedChaosComparison = computed(() => {
  if (poeVersion !== "2") return null;
  const exaltedAmount = marketPrice.value?.exalted?.amount;
  const chaosAmount = marketPrice.value?.chaos?.amount;
  const divineToExalted = props.divineToSecondaryCurrencies.exalted;
  const divineToChaos = props.divineToSecondaryCurrencies.chaos;
  if (
    typeof exaltedAmount !== "number" ||
    typeof chaosAmount !== "number" ||
    typeof divineToExalted !== "number" ||
    typeof divineToChaos !== "number" ||
    divineToExalted <= 0 ||
    divineToChaos <= 0
  ) {
    return null;
  }

  const exaltedInChaos = (exaltedAmount * divineToChaos) / divineToExalted;
  const result = exaltedInChaos === chaosAmount ? "同價" : exaltedInChaos < chaosAmount ? "Ex 買、C 賣" : "C 買、Ex 賣";
  return { exaltedInChaos, chaosAmount, result };
});
</script>
