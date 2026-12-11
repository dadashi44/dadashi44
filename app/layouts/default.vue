<script setup lang="ts">
const {festive, snow} = useSeason()
</script>

<template>
  <div class="grain relative flex min-h-svh flex-col">
    <SnowFall v-if="festive && snow" />
    <ScrollProgress />
    <TheHeader />
    <TheMenu />
    <main class="flex-1 pt-16 lg:pt-20">
      <slot />
    </main>
    <TheFooter />
  </div>
</template>
