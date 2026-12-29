<template>
  <private-view class="kultapp" smallHeader="true" :title="title">
    <iframe v-if="iframeSrc" ref="iframe" class="iframe" :src="iframeSrc" allow="clipboard-write"></iframe>

    <template #navigation>
      <v-list nav>
        <component v-if="navComponent" :is="navComponent" :feature="feature" />
      </v-list>
    </template>

    <template #sidebar> </template>
  </private-view>
</template>

<script lang="ts">
import booking from './booking.vue';
import contactless from './contactless.vue';
import {contactlessItems} from './contactless-items';
import {RouteLocationNormalizedLoaded, useRoute, useRouter} from 'vue-router';
import {computed, onBeforeUnmount, ref, watch} from 'vue';
import {useApi, useStores} from '@directus/extensions-sdk';
import {useHead} from '@unhead/vue';

function dataFromRoute(route: RouteLocationNormalizedLoaded) {
  return {
    feature: String(route.params.feature ?? ''),
    navComponent: route.path.split('/')[1],
  };
}

function withTheme(url: string, theme: 'light' | 'dark') {
  const u = new URL(url);
  u.searchParams.set('theme', theme);
  return u.toString();
}

export default {
  setup() {
    const {useUserStore, useSettingsStore} = useStores();
    const userStore = useUserStore?.();
    const settingsStore = useSettingsStore?.();

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const systemDark = ref(media.matches);
    const onChange = (e: MediaQueryListEvent) => (systemDark.value = e.matches);
    media.addEventListener('change', onChange);
    onBeforeUnmount(() => media.removeEventListener('change', onChange));

    const theme = computed(() => {
      const appearance =
        userStore?.currentUser?.appearance ??
        settingsStore?.settings?.default_appearance ??
        'auto';
      if (appearance === 'light' || appearance === 'dark') {
        return appearance;
      }
      return systemDark.value ? 'dark' : 'light';
    });

    // Loaded here rather than in booking.vue: on phones the nav (and booking.vue)
    // is only mounted while the drawer is open
    const api = useApi();
    const route = useRoute();
    const router = useRouter();
    const bookingEvents = ref<{id: string; start: string}[]>([]);
    watch(
      () => route.path.split('/')[1] === 'booking',
      async (isBooking) => {
        if (!isBooking || bookingEvents.value.length) return;
        const {data} = await api.get('/items/Event', {
          params: {
            sort: '-start',
            fields: 'id,start',
            filter: {eventType: {_eq: 'Kulturspektakel'}, bandApplicationStart: {_nnull: true}},
          },
        });
        bookingEvents.value = data.data;
      },
      {immediate: true},
    );

    // Without a selected event, open the most recent one
    watch(
      () => [route.path, bookingEvents.value] as const,
      () => {
        const latest = bookingEvents.value[0];
        if (route.path.split('/')[1] === 'booking' && !route.params.feature && latest) {
          router.replace(`/booking/${latest.id}`);
        }
      },
      {immediate: true},
    );

    const title = computed(() => {
      const {navComponent, feature} = dataFromRoute(route);
      if (navComponent === 'contactless') {
        return contactlessItems.find((item) => item.url === feature)?.label ?? 'Contactless';
      }
      if (navComponent === 'booking') {
        if (feature === 'stats') return 'Booking-Statistik';
        const event = bookingEvents.value.find((e) => String(e.id) === feature);
        return event ? `Booking ${new Date(event.start).getFullYear()}` : 'Booking';
      }
      return 'App';
    });
    // Directus's head instance, injected by its string key "usehead", so it
    // goes through the app's "%s · %projectName" title template
    useHead({title});

    return {theme, bookingEvents, title};
  },
  mounted() {
    setTimeout(() => {
      this.$refs.iframe?.contentWindow?.focus();
    }, 200);
  },
  components: {
    booking,
    contactless,
  },
  computed: {
    iframeSrc() {
      if (this.navComponent === 'contactless' && this.feature === 'lists') {
        return withTheme('https://www.kulturspektakel.de/crew/contactless/lists', this.theme);
      }
      if (this.navComponent === 'contactless' && this.feature === 'free') {
        return withTheme('https://www.kulturspektakel.de/crew/contactless/free', this.theme);
      }
      if (this.navComponent === 'contactless' && this.feature === 'token') {
        return withTheme('https://www.kulturspektakel.de/crew/contactless/token', this.theme);
      }
      if (this.navComponent === 'contactless' && this.feature === 'revenue') {
        return withTheme('https://www.kulturspektakel.de/crew/contactless', this.theme);
      }
      if (this.navComponent === 'booking') {
        // wait for the redirect to the latest event
        if (!this.feature) {
          return null;
        }
        return withTheme(`https://www.kulturspektakel.de/crew/booking/${this.feature}`, this.theme);
      }
      return withTheme(`https://app.kulturspektakel.de/${this.navComponent}/${this.feature}`, this.theme);
    },
  },
  watch: {
    $route() {
      const {navComponent, feature} = dataFromRoute(this.$route);
      this.navComponent = navComponent;
      this.feature = feature;
    },
  },
  data() {
    return dataFromRoute(this.$route);
  },
};
</script>

<style>
body {overflow: hidden;}
/* The header's end cell only holds empty actions and the sidebar toggle.
   The whole header is only needed for its nav toggle, which Directus renders
   only when the nav isn't shown inline (below ~1152px, or when collapsed). */
.kultapp #sidebar,
.kultapp #main-content .header-bar > .cell.end,
.kultapp #main-content .header-bar:not(:has(.nav-toggle)) {
  display: none;
}
/* Below Directus's sm breakpoint (36rem) the header is two rows tall, the
   second for the end cell; shrink it to the title row */
@media (max-width: 35.99rem) {
  .kultapp #main-content .header-bar {
    block-size: calc(var(--header-bar-height) + var(--theme--shell--border-width));
  }
}
/* Directus 12 always renders the right sidebar as a collapsible split pane;
   collapse the grid to the content column and drop the pane and its divider */
.kultapp .main-split {
  grid-template-columns: 1fr !important;
}
.kultapp .main-split > .sp-divider,
.kultapp .main-split > .sp-end {
  display: none;
}
.kultapp .main-split > .sp-start {
  border-inline-end: none !important;
}
/* Directus disables iframe pointer events while .root-split is :active to
   protect divider drags, but touch makes it :active on every tap, which
   cancels taps inside the iframe on phones. Only keep it while dragging. */
.kultapp .root-split:not(.sp-dragging):active iframe.iframe {
  pointer-events: auto !important;
}
</style>

<style scoped>
.iframe {
  border: 0;
  width: 100%;
  height: calc(100% - 7px);
}
</style>
