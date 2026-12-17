<template>
  <v-notice v-if="error" type="danger">{{ error }}</v-notice>
  <v-notice v-else-if="!loading && items.length === 0" type="warning">
    "{{ field }}" is not a PostgreSQL enum column
  </v-notice>
  <v-select
    v-else
    :model-value="value"
    :items="items"
    :disabled="disabled || loading"
    :show-deselect="allowNone"
    :placeholder="loading ? 'Loading…' : 'Select an option'"
    @update:model-value="emit('input', $event ?? null)"
  />
</template>

<script setup lang="ts">
import {useApi} from '@directus/extensions-sdk';
import {ref, watch} from 'vue';

const props = withDefaults(
  defineProps<{
    value?: string | null;
    collection: string;
    field: string;
    disabled?: boolean;
    allowNone?: boolean;
  }>(),
  {value: null, disabled: false, allowNone: false},
);

const emit = defineEmits<{input: [value: string | null]}>();

const api = useApi();
const items = ref<{text: string; value: string}[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

watch(
  () => [props.collection, props.field],
  async ([collection, field]) => {
    loading.value = true;
    error.value = null;
    try {
      const {data} = await api.get<string[]>(
        `/enum-values/${encodeURIComponent(collection!)}/${encodeURIComponent(field!)}`,
      );
      items.value = data.map((value) => ({text: value, value}));
    } catch (e: any) {
      error.value =
        e?.response?.data?.errors?.[0]?.message ?? 'Could not load enum values';
    } finally {
      loading.value = false;
    }
  },
  {immediate: true},
);
</script>
