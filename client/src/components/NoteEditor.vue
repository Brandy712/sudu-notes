<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';

const TITLE_MAX = 120;
const CONTENT_MAX = 20000;

const props = defineProps({
  note: { type: Object, default: null },
  saving: { type: Boolean, default: false },
});
const emit = defineEmits(['save', 'close']);

const title = ref(props.note?.title ?? '');
const content = ref(props.note?.content ?? '');
const touched = ref(false);
const titleInput = ref(null);

const isEdit = computed(() => Boolean(props.note));
const titleError = computed(() => {
  if (!touched.value) return '';
  if (!title.value.trim()) return 'Please give your note a title.';
  if (title.value.length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`;
  return '';
});
const dirty = computed(
  () => title.value !== (props.note?.title ?? '') || content.value !== (props.note?.content ?? '')
);

function submit() {
  touched.value = true;
  if (titleError.value || props.saving) return;
  emit('save', { title: title.value.trim(), content: content.value });
}

function close() {
  if (dirty.value && !window.confirm('Discard your unsaved changes?')) return;
  emit('close');
}

function onKeydown(e) {
  if (e.key === 'Escape') close();
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown);
  document.body.style.overflow = 'hidden';
  await nextTick();
  titleInput.value?.focus();
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <div class="overlay" @mousedown.self="close">
    <form class="modal editor" role="dialog" aria-modal="true" aria-labelledby="editor-title" @submit.prevent="submit">
      <header class="modal-header">
        <h2 id="editor-title">{{ isEdit ? 'Edit note' : 'New note' }}</h2>
        <button type="button" class="icon-btn" aria-label="Close" @click="close">✕</button>
      </header>

      <label class="field">
        <span>Title</span>
        <input
          ref="titleInput"
          v-model="title"
          :maxlength="TITLE_MAX"
          :aria-invalid="Boolean(titleError)"
          placeholder="e.g. Sprint planning"
          @blur="touched = true"
        />
        <small v-if="titleError" class="error">{{ titleError }}</small>
      </label>

      <label class="field">
        <span>Content</span>
        <textarea v-model="content" :maxlength="CONTENT_MAX" rows="10" placeholder="Write anything…" />
        <small class="hint">{{ content.length.toLocaleString() }} / {{ CONTENT_MAX.toLocaleString() }}</small>
      </label>

      <footer class="modal-actions">
        <span class="shortcut">Ctrl/⌘ + Enter to save</span>
        <button type="button" class="btn btn-ghost" @click="close">Cancel</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          {{ saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create note' }}
        </button>
      </footer>
    </form>
  </div>
</template>
