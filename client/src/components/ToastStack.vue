<script setup>
defineProps({ toasts: { type: Array, required: true } });
</script>

<template>
  <div class="toasts" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="t.type">
        <span aria-hidden="true">{{ t.type === 'error' ? '⚠️' : '✅' }}</span>
        {{ t.message }}
      </div>
    </TransitionGroup>
  </div>
</template>
