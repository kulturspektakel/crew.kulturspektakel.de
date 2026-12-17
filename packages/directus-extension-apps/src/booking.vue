<template>
  <v-list-item
    v-for="item in items"
    clickable
    :key="item.id"
    :to="`/booking/${item.id}`"
    :active="feature === item.id"
  >
    <v-list-item-icon><v-icon name="calendar_month" /></v-list-item-icon>
    <v-list-item-content>
      <v-text-overflow :text="new Date(item.start).getFullYear()" />
    </v-list-item-content>
  </v-list-item>
</template>

<script lang="ts">
import {useItems} from '@directus/extensions-sdk';
import {ref, watchEffect} from 'vue';
import {useRouter} from 'vue-router';

export default {
  props: {
    feature: {
      type: String,
    },
  },
  setup(props: {feature?: string}) {
    const router = useRouter();
    const {items} = useItems(ref('Event'), {
      sort: ref(['-start']),
      fields: ref(['id', 'start']),
      filter: ref({
        eventType: {
          _eq: 'Kulturspektakel',
        },
        bandApplicationStart: {
          _nnull: true,
        },
      }),
    });

    // Without a selected event, open the most recent one
    watchEffect(() => {
      const latest = items.value[0];
      if (!props.feature && latest) {
        router.replace(`/booking/${latest.id}`);
      }
    });

    return {items};
  },
};
</script>
