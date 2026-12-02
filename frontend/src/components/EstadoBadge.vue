<script setup>
defineProps({ estado: { type: String, required: true } })
</script>

<template>
  <span class="badge" :class="estado">{{ estado }}</span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
  text-transform: capitalize;
  background: #e2e8f0;
  color: #334155;
  white-space: nowrap;
}

.pendiente {
  background: #fef3c7;
  color: #b45309;
}

.aceptada {
  background: #dcfce7;
  color: #15803d;
}

.rechazada {
  background: #fee2e2;
  color: #b91c1c;
}

.completada {
  background: #dbeafe;
  color: #1d4ed8;
}
</style>
