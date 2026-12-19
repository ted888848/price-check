<template>
  <div class="flex flex-col items-start gap-4 p-5 text-white">
    <div class="text-xl">POE2 探險 OCR 設定</div>
    <div class="flex items-center gap-3">
      <span class="text-lg">OCR 快捷鍵</span>
      <KeyInput v-model:hotkey="config.ocrHotkey" class="h-fit w-200px" />
    </div>
    <label class="flex items-center gap-3 text-lg">
      <span>&#x986F;&#x793A;&#x79D2;&#x6578;</span>
      <input v-model.number="config.ocrDisplayDuration" type="number" min="0.5" max="60" step="0.5" class="w-24 rounded bg-slate-800 px-2 py-1 text-white" @change="normalizeOcrDisplayDuration" />
      <span class="text-sm text-slate-300">&#x79D2;</span>
    </label>
    <div class="flex gap-2">
      <button class="rounded bg-blue-500 px-3 py-1 disabled:opacity-50" :disabled="config.poeVersion !== '2'" @click="startRegionSelection">
        {{ config.ocrRegion ? "重新框選位置" : "框選 OCR 位置" }}
      </button>
      <button v-if="config.ocrRegion" class="rounded bg-red-500 px-3 py-1" @click="config.ocrRegion = null">清除位置</button>
    </div>
    <div v-if="config.ocrRegion" class="text-sm text-slate-200">
      已設定：X {{ Math.round(config.ocrRegion.x) }}、Y {{ Math.round(config.ocrRegion.y) }}，
      {{ Math.round(config.ocrRegion.width) }} × {{ Math.round(config.ocrRegion.height) }}
    </div>
    <div v-else class="text-sm text-slate-200">尚未設定 OCR 範圍。框選完成後，請按視窗下方的「確認」儲存設定。</div>
    <div v-if="config.ocrRegion" class="text-sm text-slate-200">位置變更後，請按視窗下方的「確認」儲存設定。</div>
    <div v-if="config.poeVersion !== '2'" class="text-amber-300">OCR 僅適用於 POE2，請先切換為 POE2 設定。</div>
    <div v-if="config.poeVersion === '2'" class="flex max-w-2xl flex-col items-start gap-2 rounded bg-slate-800 p-3 text-sm">
      <div>
        <span class="font-semibold">&#x7E41;&#x9AD4;&#x4E2D;&#x6587; OCR&#xFF1A;</span>
        <span v-if="isCheckingOcrSupport">&#x6AA2;&#x67E5;&#x4E2D;...</span>
        <span v-else-if="traditionalChineseOcrSupported === true" class="text-green-400">&#x5DF2;&#x5B89;&#x88DD;&#xFF0C;&#x53EF;&#x4F7F;&#x7528;</span>
        <span v-else-if="traditionalChineseOcrSupported === false" class="text-amber-300">&#x672A;&#x5B89;&#x88DD;&#x6216;&#x4E0D;&#x652F;&#x63F4;</span>
        <span v-else>&#x72C0;&#x614B;&#x672A;&#x77E5;</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="rounded bg-blue-500 px-3 py-1 disabled:opacity-50" :disabled="isCheckingOcrSupport || isInstallingOcr" @click="checkTraditionalChineseOcr">
          &#x91CD;&#x65B0;&#x6AA2;&#x67E5;
        </button>
        <button class="rounded bg-green-600 px-3 py-1 disabled:opacity-50" :disabled="isCheckingOcrSupport || traditionalChineseOcrSupported === true || isInstallingOcr" @click="installTraditionalChineseOcr">
          {{ isInstallingOcr ? '\u958b\u555f\u4e2d...' : '\u5b89\u88dd\u7e41\u9ad4\u4e2d\u6587 OCR' }}
        </button>
      </div>
      <p v-if="installMessage" class="text-slate-300">{{ installMessage }}</p>
      <p class="text-slate-300">&#x4E5F;&#x53EF;&#x4EE5;&#x4EE5;&#x7CFB;&#x7D71;&#x7BA1;&#x7406;&#x54E1;&#x8EAB;&#x5206;&#x958B;&#x555F; PowerShell&#xFF0C;&#x57F7;&#x884C;&#xFF1A;</p>
      <code class="select-all rounded bg-black/40 p-2">Get-WindowsCapability -Online | Where-Object { $_.Name -Like 'Language.OCR*zh-TW*' } | Add-WindowsCapability -Online</code>
    </div>
  </div>
  <OcrRegionSelector v-if="isSelectingOcrRegion" @selected="finishRegionSelection" @cancel="stopRegionSelection" />
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import IPC from "@/ipc";
import OcrRegionSelector from "../OcrRegionSelector.vue";
import KeyInput from "../../components/utility/KeyInput.vue";

const config = defineModel<Config>("config", { required: true });
const isSelectingOcrRegion = ref(false);
const traditionalChineseOcrSupported = ref<boolean | null>(null);
const isCheckingOcrSupport = ref(false);
const isInstallingOcr = ref(false);
const installMessage = ref("");

function normalizeOcrDisplayDuration() {
  const duration = Number(config.value.ocrDisplayDuration);
  config.value.ocrDisplayDuration = Number.isFinite(duration) ? Math.min(60, Math.max(0.5, duration)) : 7.5;
}

async function checkTraditionalChineseOcr() {
  isCheckingOcrSupport.value = true;
  try {
    traditionalChineseOcrSupported.value = await window.ipc.invoke(IPC.GET_OCR_LANGUAGE_SUPPORT);
  } catch {
    traditionalChineseOcrSupported.value = false;
  } finally {
    isCheckingOcrSupport.value = false;
  }
}

async function installTraditionalChineseOcr() {
  isInstallingOcr.value = true;
  installMessage.value = "";
  try {
    const started = await window.ipc.invoke(IPC.INSTALL_OCR_LANGUAGE);
    installMessage.value = started
      ? "\u5df2\u958b\u555f\u7cfb\u7d71\u7ba1\u7406\u54e1 PowerShell\u3002\u5b89\u88dd\u5b8c\u6210\u5f8c\u8acb\u91cd\u65b0\u555f\u52d5\u7a0b\u5f0f\u518d\u6aa2\u67e5\u3002"
      : "\u7121\u6cd5\u958b\u555f PowerShell\uff0c\u8acb\u4ee5\u7cfb\u7d71\u7ba1\u7406\u54e1\u8eab\u5206\u57f7\u884c\u4e0a\u65b9\u6307\u4ee4\u3002";
  } catch {
    installMessage.value = "\u7121\u6cd5\u958b\u555f PowerShell\uff0c\u8acb\u4ee5\u7cfb\u7d71\u7ba1\u7406\u54e1\u8eab\u5206\u57f7\u884c\u4e0a\u65b9\u6307\u4ee4\u3002";
  } finally {
    isInstallingOcr.value = false;
  }
}

function startRegionSelection() {
  isSelectingOcrRegion.value = true;
}

function finishRegionSelection(region: OcrRegion) {
  config.value.ocrRegion = {
    x: window.screenX + region.x,
    y: window.screenY + region.y,
    width: region.width,
    height: region.height,
  };
  stopRegionSelection();
}

function stopRegionSelection() {
  isSelectingOcrRegion.value = false;
}

watch(isSelectingOcrRegion, (isSelecting) => {
  document.body.classList.toggle("ocr-region-selecting", isSelecting);
});

onMounted(() => {
  if (config.value.ocrDisplayDuration === undefined) config.value.ocrDisplayDuration = 7.5;
  document.body.classList.toggle("ocr-region-selecting", isSelectingOcrRegion.value);
  void checkTraditionalChineseOcr();
});

onUnmounted(() => {
  document.body.classList.remove("ocr-region-selecting");
});
</script>
