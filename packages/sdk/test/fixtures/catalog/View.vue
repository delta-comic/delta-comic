<script setup lang="ts">
import { DcEnvironment } from '@delta-comic/client/ui'
</script>

<template>
  <DcEnvironment name="fixture" :args="{}" />
  <span class="title">Delta</span>
</template>
<style>
.title {
  color: red;
}
</style>