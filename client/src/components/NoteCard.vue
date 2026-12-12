<script setup>
import { computed } from 'vue';

const props = defineProps({ note: { type: Object, required: true } });
defineEmits(['edit', 'delete']);

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const updated = computed(() => formatter.format(new Date(props.note.updatedAt)));
const edited = computed(() => props.note.updatedAt !== props.note.createdAt);
const words = computed(() => props.note.content.trim().split(/\s+/).filter(Boolean).length);

// A stable accent colour per note so the grid isn't monotone.
const hues = [262, 199, 330, 160, 28, 222];
const accent = computed(() => `hsl(${hues[props.note.id % hues.length]} 85% 62%)`);
</script>

<template>
  <article class="card" :style="{ '--accent': accent }" tabindex="0" @keydown.enter.self="$emit('edit', note)">
    <div class="card-body" @click="$emit('edit', note)">
      <h3 class="card-title">{{ note.title }}</h3>
      <p v-if="note.content" class="card-content">{{ note.content }}</p>
      <p v-else class="card-content muted">No content</p>
    </div>
    <footer class="card-footer">
      <span class="meta" :title="`Created ${new Date(note.createdAt).toLocaleString()}`">
        {{ edited ? 'Edited' : 'Created' }} {{ updated }} · {{ words }} {{ words === 1 ? 'word' : 'words' }}
      </span>
      <div class="card-actions">
        <button class="icon-btn" :aria-label="`Edit ${note.title}`" @click="$emit('edit', note)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17.25V20h2.75L17.8 8.94l-2.75-2.75L4 17.25ZM20.7 6.04a1 1 0 0 0 0-1.41l-1.33-1.33a1 1 0 0 0-1.41 0L16.9 4.36l2.75 2.75 1.05-1.07Z" /></svg>
        </button>
        <button class="icon-btn danger" :aria-label="`Delete ${note.title}`" @click="$emit('delete', note)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z" /></svg>
        </button>
      </div>
    </footer>
  </article>
</template>
