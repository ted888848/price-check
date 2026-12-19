<template>
  <div v-if="marketPrice" class="text-18px center gap-2px my-1 flex-col text-center text-white">
    <div class="center text-16px gap-1">
      <span>市場價:</span>
      <ElTooltip placement="top">
        <template #content>
          <div>
            <div>PoE1：D 與 C 比較，較便宜<span class="text-green-500">綠色</span>、較貴<span class="text-red-500">紅色</span>。</div>
            <div>
              PoE2：依折合 E 價排序，最便宜<span class="text-green-500">綠色</span>、中間 <span class="text-red-300">淡紅色</span>、最貴<span
                class="text-red-700"
                >深紅色</span
              >；同價顏色相同。
            </div>
          </div>
        </template>
        <div class="i-material-symbols:info-outline size-4 cursor-help" />
      </ElTooltip>
    </div>
    <MarketPrice
      v-if="marketPrice.divine && marketPrice.divine.amount !== null"
      :amount="marketPrice.divine.amount"
      :timestamp="marketPrice.divine.timestamp"
      :item-image="itemImage"
      :currency-image="divineImage"
      :price-color="marketPriceColors.divine"
      type="divine"
    />
    <MarketPrice
      v-if="marketPrice.chaos && marketPrice.chaos.amount !== null"
      :amount="marketPrice.chaos.amount"
      :timestamp="marketPrice.chaos.timestamp"
      :item-image="itemImage"
      :currency-image="getCurrencyImage('chaos')"
      :price-color="marketPriceColors.chaos"
      type="chaosOrEx"
    />
    <MarketPrice
      v-if="marketPrice.exalted && marketPrice.exalted.amount !== null"
      :amount="marketPrice.exalted.amount"
      :timestamp="marketPrice.exalted.timestamp"
      :item-image="itemImage"
      :currency-image="getCurrencyImage('exalted')"
      :price-color="marketPriceColors.exalted"
      type="chaosOrEx"
    />
    <div v-if="poeVersion === '2'" class="grid grid-cols-[max-content_auto_max-content] justify-center gap-x-1 text-sm text-yellow-300">
      <div v-if="marketPricesInExalted.divine !== null" class="col-span-3 grid [grid-template-columns:subgrid]">
        <span>D 價折合</span>
        <span class="text-right">{{ marketPriceFormatter(marketPricesInExalted.divine) }}</span>
        <span>E/件</span>
      </div>
      <div v-if="marketPricesInExalted.chaos !== null" class="col-span-3 grid [grid-template-columns:subgrid]">
        <span>C 價折合</span>
        <span class="text-right">{{ marketPriceFormatter(marketPricesInExalted.chaos) }}</span>
        <span>E/件</span>
      </div>
      <div v-if="marketPricesInExalted.exalted !== null" class="col-span-3 grid [grid-template-columns:subgrid]">
        <span>E 價</span>
        <span class="text-right">{{ marketPriceFormatter(marketPricesInExalted.exalted) }}</span>
        <span>E/件</span>
      </div>
    </div>
    <div v-else class="grid grid-cols-[max-content_auto_max-content] justify-center gap-x-1 text-sm text-yellow-300">
      <div v-if="marketPricesInChaos.divine !== null" class="col-span-3 grid [grid-template-columns:subgrid]">
        <span>D 價折合</span>
        <span class="text-right">{{ marketPriceFormatter(marketPricesInChaos.divine) }}</span>
        <span>C/件</span>
      </div>
      <div v-if="marketPricesInChaos.chaos !== null" class="col-span-3 grid [grid-template-columns:subgrid]">
        <span>C 價</span>
        <span class="text-right">{{ marketPriceFormatter(marketPricesInChaos.chaos) }}</span>
        <span>C/件</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { ElTooltip } from "element-plus";
import { computed } from "vue";
import { poeVersion, type DivineCurrencyRates } from "@/renderer/lib";
import { APIStatic, divineImage, getCurrencyImage } from "@/renderer/lib/APIdata";
import { getMarketPrice, marketQueryOption } from "@/renderer/lib/market";
import MarketPrice from "./MarketPrice.vue";

const props = defineProps<{
  item: ParsedItem;
  leagueSelect: string;
  divineToSecondaryCurrencies: DivineCurrencyRates;
  chaosToExaltedRate: number | null;
}>();

const { data: marketData } = useQuery(marketQueryOption);
const itemImage = computed(() => {
  const image = APIStatic.find((ele) => ele.id === props.item.itemID)?.image;
  return image ? `${import.meta.env.VITE_POE_URL_BASE}${image}` : "";
});
const marketPrice = computed(() => {
  return marketData.value ? getMarketPrice(props.item, marketData.value, props.leagueSelect) : null;
});
const marketPriceFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 2 }).format;
type PriceColor = "text-red-300" | "text-red-500" | "text-red-700" | "text-green-500";
const comparePrices = (amount: number, baseline: number): PriceColor | undefined => {
  if (amount < baseline) return "text-green-500";
  if (amount > baseline) return "text-red-500";
  return undefined;
};
const marketPricesInChaos = computed(() => {
  const divineAmount = marketPrice.value?.divine?.amount;
  const chaosAmount = marketPrice.value?.chaos?.amount;
  const divineToChaos = props.divineToSecondaryCurrencies.chaos;
  const convertedDivineAmount =
    typeof divineAmount === "number" &&
    Number.isFinite(divineAmount) &&
    typeof divineToChaos === "number" &&
    Number.isFinite(divineToChaos) &&
    divineToChaos > 0
      ? divineAmount * divineToChaos
      : null;
  return {
    divine: convertedDivineAmount !== null && Number.isFinite(convertedDivineAmount) ? convertedDivineAmount : null,
    chaos: typeof chaosAmount === "number" && Number.isFinite(chaosAmount) ? chaosAmount : null,
  };
});
const marketPricesInExalted = computed(() => {
  const divineAmount = marketPrice.value?.divine?.amount;
  const exaltedAmount = marketPrice.value?.exalted?.amount;
  const chaosAmount = marketPrice.value?.chaos?.amount;
  const divineToExalted = props.divineToSecondaryCurrencies.exalted;
  const chaosToExaltedRate = props.chaosToExaltedRate;
  const divineInExalted =
    typeof divineAmount === "number" &&
    Number.isFinite(divineAmount) &&
    typeof divineToExalted === "number" &&
    Number.isFinite(divineToExalted) &&
    divineToExalted > 0
      ? divineAmount * divineToExalted
      : null;
  const exaltedPrice = typeof exaltedAmount === "number" && Number.isFinite(exaltedAmount) ? exaltedAmount : null;
  const chaosInExalted =
    typeof chaosAmount === "number" &&
    Number.isFinite(chaosAmount) &&
    typeof chaosToExaltedRate === "number" &&
    Number.isFinite(chaosToExaltedRate) &&
    chaosToExaltedRate > 0
      ? chaosAmount * chaosToExaltedRate
      : null;
  return {
    divine: divineInExalted !== null && Number.isFinite(divineInExalted) ? divineInExalted : null,
    exalted: exaltedPrice,
    chaos: chaosInExalted !== null && Number.isFinite(chaosInExalted) ? chaosInExalted : null,
  };
});
const marketPriceColors = computed(() => {
  if (poeVersion === "2") {
    const prices = marketPricesInExalted.value;
    const availablePrices = [prices.divine, prices.exalted, prices.chaos].filter((amount): amount is number => amount !== null);
    const sortedUniquePrices = [...new Set(availablePrices)].sort((a, b) => a - b);
    if (sortedUniquePrices.length === 1) return {};

    const getRankColor = (amount: number): PriceColor => {
      const rank = sortedUniquePrices.indexOf(amount);
      if (rank === 0) return "text-green-500";
      if (rank === sortedUniquePrices.length - 1) return "text-red-700";
      return "text-red-300";
    };
    return {
      divine: prices.divine === null ? undefined : getRankColor(prices.divine),
      exalted: prices.exalted === null ? undefined : getRankColor(prices.exalted),
      chaos: prices.chaos === null ? undefined : getRankColor(prices.chaos),
    };
  }

  const { divine, chaos } = marketPricesInChaos.value;
  if (divine === null || chaos === null) return {};
  return {
    divine: comparePrices(divine, chaos),
    chaos: comparePrices(chaos, divine),
  };
});
</script>
