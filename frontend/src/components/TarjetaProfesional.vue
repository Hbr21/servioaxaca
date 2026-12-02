<script setup>
import { computed } from 'vue'

const props = defineProps({ profesional: { type: Object, required: true } })

const iniciales = computed(() =>
  (props.profesional?.nombre || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
)
</script>

<template>
  <article class="card tarjeta">
    <div class="tarjeta-top">
      <div class="avatar">{{ iniciales }}</div>
      <div class="tarjeta-head">
        <h4>{{ profesional.nombre }}</h4>
        <div class="meta-pills">
          <span class="pill-oficio">{{ profesional.oficio }}</span>
          <span class="pill-zona">📍 {{ profesional.zona }}</span>
        </div>
      </div>
    </div>

    <p v-if="profesional.descripcion" class="desc">{{ profesional.descripcion }}</p>
    <p v-if="profesional.telefono" class="tel">📞 {{ profesional.telefono }}</p>

    <div v-if="$slots.default" class="tarjeta-footer">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.tarjeta {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  height: 100%;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.tarjeta:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

.tarjeta-top {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--primary-soft);
  color: var(--primary);
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.tarjeta-head {
  min-width: 0;
}

.tarjeta-head h4 {
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.25rem;
}

.pill-oficio,
.pill-zona {
  font-size: 0.75rem;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
}

.pill-oficio {
  background: #fef3c7;
  color: #b45309;
  font-weight: 600;
}

.pill-zona {
  background: var(--surface-alt);
  color: var(--text-muted);
  border: 1px solid var(--border);
}

.desc {
  margin: 0;
  color: var(--text-muted);
  font-size: 0.9rem;
  line-height: 1.45;
}

.tel {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--text);
}

.tarjeta-footer {
  margin-top: auto;
  padding-top: 0.35rem;
}

.tarjeta-footer :deep(button) {
  width: 100%;
}
</style>
