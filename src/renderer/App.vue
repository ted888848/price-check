<template>
  <OverlayWindow />
  <PriceCheck />
</template>

<script setup lang="ts">
import { useQuery } from "@tanstack/vue-query";
import { loadAPIData } from "./lib/APIdata";
import { marketQueryOption } from "./lib/market";
import OverlayWindow from "./view/OverlayWindow/OverlayWindow.vue";
import PriceCheck from "./view/PriceCheck/PriceCheck.vue";

loadAPIData();

useQuery(marketQueryOption);
</script>
