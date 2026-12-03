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

const telefonoLimpio = computed(() => (props.profesional?.telefono || '').replace(/\D/g, ''))

const perfilRuta = computed(() =>
  props.profesional?.usuario_id
    ? `/profesional/${props.profesional.usuario_id}`
    : `/profesional/pub-${props.profesional.id}`
)
</script>

<template>
  <article class="card tarjeta">
    <router-link :to="perfilRuta" class="tarjeta-top">
      <div class="avatar">{{ iniciales }}</div>
      <div class="tarjeta-head">
        <div class="name-row">
          <h4>{{ profesional.nombre }}</h4>
          <span v-if="profesional.total_resenas > 0" class="rating-pill">
            ★ {{ profesional.promedio_calificacion }} ({{ profesional.total_resenas }})
          </span>
        </div>
        <div class="meta-pills">
          <span class="pill-oficio">{{ profesional.oficio }}</span>
          <span class="pill-zona">📍 {{ profesional.zona }}</span>
        </div>
      </div>
    </router-link>

    <p v-if="profesional.descripcion" class="desc">{{ profesional.descripcion }}</p>

    <div v-if="profesional.telefono" class="contact-row">
      <a v-if="telefonoLimpio" :href="`tel:${telefonoLimpio}`" class="contact-link">
        📞 {{ profesional.telefono }}
      </a>
      <span v-else class="contact-text">📞 {{ profesional.telefono }}</span>

      <a
        v-if="telefonoLimpio.length >= 10"
        :href="`https://wa.me/${telefonoLimpio.length === 10 ? '52' + telefonoLimpio : telefonoLimpio}`"
        target="_blank"
        rel="noopener noreferrer"
        class="wa-link"
      >
        WhatsApp
      </a>
    </div>

    <div class="tarjeta-links">
      <router-link :to="perfilRuta" class="ver-perfil">Ver perfil, trabajos y reseñas →</router-link>
    </div>

    <div v-if="$slots.default" class="tarjeta-footer">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.tarjeta {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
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
  color: inherit;
  text-decoration: none;
}

.tarjeta-top:hover {
  text-decoration: none;
}

.tarjeta-top:hover h4 {
  color: var(--primary);
}

.avatar {
  width: 44px;
  height: 44px;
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
  flex: 1;
}

.name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
}

.tarjeta-head h4 {
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.15s ease;
}

.rating-pill {
  font-size: 0.75rem;
  font-weight: 600;
  color: #b45309;
  background: #fef3c7;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  white-space: nowrap;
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
  line-height: 1.48;
}

.contact-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.87rem;
}

.contact-link,
.contact-text {
  color: var(--text);
  font-weight: 500;
}

.wa-link {
  font-size: 0.78rem;
  font-weight: 600;
  background: #dcfce7;
  color: #15803d;
  padding: 0.18rem 0.55rem;
  border-radius: 999px;
}

.wa-link:hover {
  background: #bbf7d0;
  text-decoration: none;
}

.tarjeta-links {
  font-size: 0.84rem;
  font-weight: 500;
}

.ver-perfil {
  color: var(--primary);
}

.tarjeta-footer {
  margin-top: auto;
  padding-top: 0.35rem;
}

.tarjeta-footer :deep(button),
.tarjeta-footer :deep(a.btn-link) {
  width: 100%;
}
</style>
