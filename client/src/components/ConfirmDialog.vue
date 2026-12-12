<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

defineProps({
  title: { type: String, required: true },
  message: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Confirm' },
  busy: { type: Boolean, default: false },
});
const emit = defineEmits(['confirm', 'cancel']);
const cancelBtn = ref(null);

function onKeydown(e) {
  if (e.key === 'Escape') emit('cancel');
}
onMounted(() => {
  window.addEventListener('keydown', onKeydown);
  cancelBtn.value?.focus(); // safest default for a destructive action
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="overlay" @mousedown.self="emit('cancel')">
    <div class="modal confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
      <div class="confirm-icon" aria-hidden="true">🗑️</div>
      <h2 id="confirm-title">{{ title }}</h2>
      <p id="confirm-msg">{{ message }}</p>
      <div class="modal-actions">
        <button ref="cancelBtn" class="btn btn-ghost" @click="emit('cancel')">Cancel</button>
        <button class="btn btn-danger" :disabled="busy" @click="emit('confirm')">
          {{ busy ? 'Deleting…' : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
