<template>
  <Teleport to="body">
    <main class="ocr-region-selector fixed inset-0 z-[10000] h-screen w-screen bg-black/35 text-white select-none" @pointerdown="startSelection">
      <div class="pointer-events-none absolute inset-0 flex items-center justify-center text-center text-2xl">
        按住滑鼠左鍵拖曳框選 OCR 範圍<br />按 Esc 取消
      </div>
      <div
        v-if="selection"
        class="pointer-events-none absolute border-2 border-amber-300 bg-blue-400/20"
        :style="{
          left: `${selection.x}px`,
          top: `${selection.y}px`,
          width: `${selection.width}px`,
          height: `${selection.height}px`,
        }"
      />
      <button class="absolute top-5 right-5 rounded bg-red-600 px-4 py-2" @pointerdown.stop @click="cancel">取消</button>
    </main>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

interface Point {
  x: number;
  y: number;
}
interface Selection extends Point {
  width: number;
  height: number;
}

const start = ref<Point>();
const selection = ref<Selection>();
const activePointerId = ref<number>();
const emit = defineEmits<{
  selected: [region: OcrRegion];
  cancel: [];
}>();

function startSelection(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  activePointerId.value = event.pointerId;
  start.value = { x: event.clientX, y: event.clientY };
  selection.value = { x: event.clientX, y: event.clientY, width: 0, height: 0 };
  window.addEventListener("pointermove", moveSelection);
  window.addEventListener("pointerup", finishSelection);
  window.addEventListener("pointercancel", cancelSelection);
}

function moveSelection(event: PointerEvent) {
  if (!start.value || event.pointerId !== activePointerId.value) return;
  selection.value = {
    x: Math.min(start.value.x, event.clientX),
    y: Math.min(start.value.y, event.clientY),
    width: Math.abs(event.clientX - start.value.x),
    height: Math.abs(event.clientY - start.value.y),
  };
}

function finishSelection(event: PointerEvent) {
  if (event.pointerId !== activePointerId.value) return;
  removePointerListeners();
  const region = selection.value;
  start.value = undefined;
  activePointerId.value = undefined;
  if (!region || region.width < 10 || region.height < 10) {
    selection.value = undefined;
    return;
  }
  emit("selected", region);
}

function cancelSelection(event: PointerEvent) {
  if (event.pointerId !== activePointerId.value) return;
  removePointerListeners();
  start.value = undefined;
  activePointerId.value = undefined;
  selection.value = undefined;
}

function removePointerListeners() {
  window.removeEventListener("pointermove", moveSelection);
  window.removeEventListener("pointerup", finishSelection);
  window.removeEventListener("pointercancel", cancelSelection);
}

function cancel() {
  emit("cancel");
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") cancel();
}

onMounted(() => window.addEventListener("keydown", handleKeydown));
onUnmounted(() => {
  window.removeEventListener("keydown", handleKeydown);
  removePointerListeners();
});
</script>
