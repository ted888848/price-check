<template>
  <div
    v-show="windowShowHide"
    class="priceCheckRoot bg-opacity-25 absolute top-0 left-0 flex h-screen w-screen bg-gray-400"
    @click.self="closePriceCheck"
  >
    <webview v-show="isWebViewOpen" v-if="enableWebView" ref="webViewRef" class="flex-1" :src="webViewSrc" partition="persist:poe-trade" />
    <div ref="priceCheckDiv" class="priceCheck flex h-full flex-col bg-gray-900" :style="priceCheckPos" :class="{ absolute: !isWebViewOpen }">
      <div class="grid max-h-9 grid-cols-[1fr_auto_1fr] items-center bg-gray-800">
        <div class="ml-1 justify-self-start">
          <MySelect v-model="currentPriceCheck" :options="priceCheckOptions" label-key="label" option-value-key="value" class="w-100px" />
        </div>
        <div class="flex items-center gap-1 justify-self-center">
          <div class="exaltedImg relative flex items-center">
            <img :src="divineImage" class="h-8 w-8" />
            <ul
              v-if="Object.keys(divineToSecondaryCurrencies).length > 0"
              class="exaltedImgTooltip invisible absolute top-full z-10 rounded bg-gray-700 text-center text-white"
            >
              <li v-for="line in divineToSecondaryCurrencyDec" :key="line.divine" class="flex min-w-max px-2 text-xl">
                {{ line.divine }} :&nbsp;
                <template v-for="(currency, index) in secondCurrencies" :key="currency">
                  <span v-if="index > 0">&nbsp;(</span>
                  <span>{{ line.amounts[currency] }}</span>
                  <span v-if="index > 0">)</span>
                </template>
              </li>
            </ul>
            <span class="text-2xl text-white">:</span>
            <template v-for="(currency, index) in secondCurrencies" :key="currency">
              <span v-if="index > 0" class="text-2xl text-white">(</span>
              <span class="text-2xl text-white">{{ divineToSecondaryCurrencies[currency] ?? 0 }}</span>
              <img :src="getCurrencyImage(currency)" class="h-8 w-8" />
              <span v-if="index > 0" class="text-2xl text-white">)</span>
            </template>
          </div>
          <div v-if="poeVersion === '2' && chaosToExaltedRate !== null" class="text-md ml-1 flex items-center whitespace-nowrap text-white">
            <img :src="getCurrencyImage('chaos')" class="h-5 w-5" />
            <span class="mx-1">= {{ secondaryCurrencyRateFormatter(chaosToExaltedRate) }}</span>
            <img :src="getCurrencyImage('exalted')" class="h-5 w-5" />
          </div>
        </div>
        <div class="mr-1 justify-self-end">
          <button class="text-white hover:text-red-500" @click="closePriceCheck">
            <div class="i-material-symbols:add-circle-rounded rotate-45 text-3xl" />
          </button>
        </div>
      </div>
      <div class="p-1">
        <MySelect
          v-model="leagueSelect"
          :options="leagues.map((v) => ({ label: v, value: v }))"
          label-key="label"
          option-value-key="value"
          class="flex-1"
        />
      </div>
      <KeepAlive v-if="currentPriceCheck">
        <NormalPriceCheck
          v-if="currentPriceCheck === 'NormalPriceCheck'"
          :item-prop="item!"
          :league-select="leagueSelect"
          :divine-to-secondary-currencies="divineToSecondaryCurrencies"
          :chaos-to-exalted-rate="chaosToExaltedRate"
          :is-overflow="isOverflow"
          @open-web-view="openWebView"
          :parse-error="parseError"
          :prev-search="prevSearch"
        />
        <HeistPriceCheck
          v-else-if="currentPriceCheck === 'HeistPriceCheck'"
          :item-prop="item!"
          :divine-to-secondary-currencies="divineToSecondaryCurrencies"
          :chaos-to-exalted-rate="chaosToExaltedRate"
          :league-select="leagueSelect"
          :is-overflow="isOverflow"
          @open-web-view="openWebView"
          :parse-error="parseError"
        />
      </KeepAlive>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { range } from "lodash-es";
import { ref, computed, nextTick, onMounted } from "vue";
import IPC from "@/ipc";
import { leagueSelectRef, poeVersion, secondCurrencies, tradeUrl, type DivineCurrencyRates } from "@/renderer/lib";
import { APIStatic, leagues, divineImage, getCurrencyImage } from "@/renderer/lib/APIdata";
import { itemAnalyze } from "@/renderer/lib/itemAnalyze";
import { setLeagueSelect } from "@/renderer/lib/league";
import { getMarketPrice, marketQueryOption } from "@/renderer/lib/market";
import MySelect from "../../components/utility/MySelect.vue";
import HeistPriceCheck from "./HeistPriceCheck.vue";
import NormalPriceCheck from "./NormalPriceCheck.vue";
const isWebViewOpen = ref(false);
const prevSearch = ref(false);
const priceCheckPos = ref({
  right: "0px",
});

// 延遲載入讓 win.webContents.on('did-attach-webview') 可以觸發事件綁定
const enableWebView = ref(false);
onMounted(() => {
  setTimeout(() => {
    enableWebView.value = true;
  }, 100);
});

const webViewSrc = ref("about:blank");
function openWebView(extendUrl: string) {
  priceCheckPos.value.right = "0px";
  isWebViewOpen.value = true;
  nextTick(() => {
    webViewSrc.value = encodeURI(`${import.meta.env.VITE_POE_URL_BASE}/${tradeUrl}/${extendUrl}`);
  });
}
function closeWebView() {
  webViewSrc.value = "about:blank";
  isWebViewOpen.value = false;
}

const windowShowHide = ref(false);
function closePriceCheck() {
  windowShowHide.value = false;
  window.ipc.send(IPC.FORCE_POE);
}

const leagueSelect = computed({
  get: () => leagueSelectRef.value,
  set: setLeagueSelect,
});
type PriceCheckTabs = "NormalPriceCheck" | "HeistPriceCheck" | undefined;
type PriceCheckOption = {
  label: string;
  value: PriceCheckTabs;
};
const priceCheckOptions: PriceCheckOption[] = [
  {
    label: "普通查價",
    value: "NormalPriceCheck",
  },
  {
    label: "劫盜查價",
    value: "HeistPriceCheck",
  },
];
const lastPriceCheckTab = ref<PriceCheckTabs>(undefined);
const currentPriceCheck = ref<PriceCheckTabs>(undefined);
const item = ref<ParsedItem | null>(null);
const parseError = ref<string | null>(null);

const { data: marketData } = useQuery(marketQueryOption);

const divineToSecondaryCurrencies = computed<DivineCurrencyRates>(() => {
  if (!leagueSelect.value || !marketData.value) return {};
  const divineMarketPrice = getMarketPrice({ itemID: "divine", baseType: "神聖石" } as ParsedItem, marketData.value, leagueSelect.value);
  const rates: DivineCurrencyRates = {};
  for (const currency of secondCurrencies) {
    const rate = divineMarketPrice?.[currency]?.amount;
    if (typeof rate === "number" && Number.isFinite(rate)) rates[currency] = Number(rate.toFixed(0));
  }
  return rates;
});

const chaosMarketPrice = computed(() => {
  if (!leagueSelect.value || !marketData.value) return null;
  const chaosBaseType = APIStatic.find((item) => item.id === "chaos")?.text ?? "";
  return getMarketPrice({ itemID: "chaos", baseType: chaosBaseType } as ParsedItem, marketData.value, leagueSelect.value);
});

const chaosToExaltedRate = computed(() => {
  if (poeVersion !== "2") return null;
  const rate = chaosMarketPrice.value?.exalted?.amount;
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
});
const secondaryCurrencyRateFormatter = new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 2 }).format;

const divineToSecondaryCurrencyDec = computed(() => {
  return range(0.1, 1, 0.1).map((divine) => {
    const amounts: DivineCurrencyRates = {};
    for (const currency of secondCurrencies) {
      const rate = divineToSecondaryCurrencies.value[currency];
      if (typeof rate === "number") amounts[currency] = Number((divine * rate).toFixed(0));
    }
    return { divine: divine.toFixed(1), amounts };
  });
});

const priceCheckDiv = ref<HTMLDivElement>();
function isOverflow() {
  if (!priceCheckDiv.value) return false;
  return priceCheckDiv.value.scrollHeight > priceCheckDiv.value.offsetHeight;
}

window.ipc.on(IPC.PRICE_CHECK_SHOW, (_e, clip: string, pos: string, prev: boolean = false) => {
  if (!item.value && prev) {
    closePriceCheck();
    return;
  }
  if (!prev) {
    closeWebView();
    priceCheckPos.value.right = pos;
    currentPriceCheck.value = "NormalPriceCheck";
    try {
      parseError.value = null;
      item.value = itemAnalyze(clip);
    } catch (e) {
      item.value = {} as ParsedItem;
      parseError.value = (e as Error).message;
      console.error(e);
    }
  } else {
    currentPriceCheck.value = lastPriceCheckTab.value;
  }
  windowShowHide.value = true;
  prevSearch.value = prev;
});
window.ipc.on(IPC.POE_ACTIVE, () => {
  windowShowHide.value = false;
  lastPriceCheckTab.value = currentPriceCheck.value;
  currentPriceCheck.value = undefined;
});
</script>

<style>
div.priceCheckRoot {
  overflow: hidden;
}

div.priceCheck {
  width: 500px;
}

input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  appearance: none;
  margin: 0;
}

.exaltedImg:hover .exaltedImgTooltip {
  visibility: visible;
}
</style>
