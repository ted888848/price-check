<template>
  <div v-if="props.amount !== null" class="center gap-2px">
    <img :src="props.currencyImage" class="w-20px h-20px flex-shrink-0" />
    <span v-if="props.amount < 1" :class="props.priceColor"> 1：{{ priceFormatter(1 / props.amount) }} </span>
    <span v-else :class="props.priceColor"> {{ priceFormatter(props.amount) }}：1 </span>
    <img v-if="props.itemImage" :src="props.itemImage" class="h-7 w-7" />
    &nbsp;({{ getTimesAgo(props.timestamp) }})
  </div>
</template>
<script setup lang="ts">
import type { TMarketQuoteRate } from "@/renderer/lib/market";

const props = defineProps<{
  amount: TMarketQuoteRate["amount"];
  timestamp: TMarketQuoteRate["timestamp"];
  itemImage: string;
  currencyImage: string;
  type: "divine" | "chaosOrEx";
  priceColor?: "text-red-300" | "text-red-500" | "text-red-700" | "text-green-500";
}>();
const rtf = new Intl.RelativeTimeFormat("zh-TW", { numeric: "auto", style: "short" });

function getTimesAgo(timestamp: number | null) {
  if (!timestamp) return "未知";
  const now = Date.now();
  const diff = now - timestamp;
  if (diff < 120 * 60 * 1000) {
    return rtf.format(-Math.round(diff / (60 * 1000)), "minute");
  } else {
    return rtf.format(-Math.round(diff / (60 * 60 * 1000)), "hour");
  }
}
const priceFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 1 }).format;
</script>
