<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { notesApi } from './api.js';
import NoteCard from './components/NoteCard.vue';
import NoteEditor from './components/NoteEditor.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import ToastStack from './components/ToastStack.vue';

const notes = ref([]);
const loading = ref(true);
const loadError = ref('');
const search = ref('');
const sortBy = ref('updated');

const editorOpen = ref(false);
const editing = ref(null); // the note being edited, or null for a new note
const saving = ref(false);

const pendingDelete = ref(null);
const deleting = ref(false);

const toasts = ref([]);
let toastId = 0;
function toast(message, type = 'success') {
  const id = ++toastId;
  toasts.value.push({ id, message, type });
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, 3000);
}

async function loadNotes() {
  loading.value = true;
  loadError.value = '';
  try {
    notes.value = await notesApi.list(search.value.trim());
  } catch (err) {
    loadError.value = err.message;
  } finally {
    loading.value = false;
  }
}

// Search runs on the server; wait until the user pauses typing.
let searchTimer;
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadNotes, 250);
});

const sortedNotes = computed(() => {
  const list = [...notes.value];
  if (sortBy.value === 'title') return list.sort((a, b) => a.title.localeCompare(b.title));
  if (sortBy.value === 'created') return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
});

function openCreate() {
  editing.value = null;
  editorOpen.value = true;
}

function openEdit(note) {
  editing.value = note;
  editorOpen.value = true;
}

async function saveNote(data) {
  saving.value = true;
  try {
    if (editing.value) {
      const updated = await notesApi.update(editing.value.id, data);
      notes.value = notes.value.map((n) => (n.id === updated.id ? updated : n));
      toast('Note updated');
    } else {
      const created = await notesApi.create(data);
      notes.value.unshift(created);
      toast('Note created');
    }
    editorOpen.value = false;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    saving.value = false;
  }
}

async function confirmDelete() {
  const note = pendingDelete.value;
  deleting.value = true;
  try {
    await notesApi.remove(note.id);
    notes.value = notes.value.filter((n) => n.id !== note.id);
    toast('Note deleted');
    pendingDelete.value = null;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    deleting.value = false;
  }
}

// Press "n" anywhere (outside a text field) to start a new note.
function onKeydown(e) {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
  if (e.key === 'n' && !typing && !editorOpen.value && !pendingDelete.value && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    openCreate();
  }
}

onMounted(() => {
  loadNotes();
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="page">
    <header class="hero">
      <div class="brand">
        <span class="logo" aria-hidden="true">🗂️</span>
        <div>
          <h1>Notebox</h1>
          <p class="tagline">Your notes, neatly filed.</p>
        </div>
      </div>
      <button class="btn btn-primary" @click="openCreate">
        <span aria-hidden="true">＋</span> New note
      </button>
    </header>

    <section class="toolbar" aria-label="Search and sort">
      <label class="search">
        <span class="sr-only">Search notes</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 0 1 5.92 12.1l4.24 4.24-1.42 1.42-4.24-4.24A7.5 7.5 0 1 1 10.5 3Zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11Z" /></svg>
        <input v-model="search" type="search" placeholder="Search titles and content…" />
      </label>
      <label class="sort">
        <span class="sr-only">Sort notes</span>
        <select v-model="sortBy">
          <option value="updated">Last updated</option>
          <option value="created">Newest first</option>
          <option value="title">Title A–Z</option>
        </select>
      </label>
      <span class="count" aria-live="polite">{{ notes.length }} {{ notes.length === 1 ? 'note' : 'notes' }}</span>
    </section>

    <main>
      <div v-if="loading && !notes.length" class="grid" aria-busy="true">
        <div v-for="i in 6" :key="i" class="skeleton" />
      </div>

      <div v-else-if="loadError" class="state">
        <p class="state-emoji">⚠️</p>
        <h2>Couldn't load your notes</h2>
        <p>{{ loadError }}</p>
        <button class="btn btn-ghost" @click="loadNotes">Try again</button>
      </div>

      <div v-else-if="!notes.length" class="state">
        <p class="state-emoji">{{ search ? '🔍' : '📝' }}</p>
        <h2>{{ search ? 'No matching notes' : 'No notes yet' }}</h2>
        <p v-if="search">Nothing matches “{{ search }}”. Try another word.</p>
        <p v-else>Create your first note to get started. Tip: press <kbd>N</kbd>.</p>
        <button v-if="!search" class="btn btn-primary" @click="openCreate">Create a note</button>
      </div>

      <TransitionGroup v-else name="card" tag="div" class="grid">
        <NoteCard
          v-for="note in sortedNotes"
          :key="note.id"
          :note="note"
          @edit="openEdit"
          @delete="pendingDelete = $event"
        />
      </TransitionGroup>
    </main>

    <footer class="footer">Built with Vue 3 · Express · SQLite</footer>

    <NoteEditor
      v-if="editorOpen"
      :note="editing"
      :saving="saving"
      @save="saveNote"
      @close="editorOpen = false"
    />

    <ConfirmDialog
      v-if="pendingDelete"
      title="Delete this note?"
      :message="`“${pendingDelete.title}” will be permanently deleted. This can't be undone.`"
      confirm-label="Delete"
      :busy="deleting"
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />

    <ToastStack :toasts="toasts" />
  </div>
</template>
