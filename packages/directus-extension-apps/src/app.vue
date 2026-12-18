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
import {RouteLocationNormalizedLoaded} from 'vue-router';
import {computed, onBeforeUnmount, ref} from 'vue';
import {useStores} from '@directus/extensions-sdk';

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

    return {theme};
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
    title() {
      if (this.navComponent === 'contactless') {
        return contactlessItems.find((item) => item.url === this.feature)?.label ?? 'Contactless';
      }
      if (this.navComponent === 'booking') {
        return 'Booking';
      }
      return 'App';
    },
    iframeSrc() {
      if (this.navComponent === 'contactless' && this.feature === 'lists') {
        return withTheme('https://www.kulturspektakel.de/crew/produkte', this.theme);
      }
      if (this.navComponent === 'contactless' && this.feature === 'token') {
        return withTheme('https://www.kulturspektakel.de/crew/contactless/token', this.theme);
      }
      if (this.navComponent === 'contactless' && this.feature === 'revenue') {
        return 'https://app.hex.tech/2d68bee1-7fb2-431f-b6d6-fcda5e55d400/app/Buden-030NfVP7MEymudGImXoKpz/latest';
      }
      if (this.navComponent === 'booking') {
        // wait for booking.vue to redirect to the latest event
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
/* The header's end cell only holds empty actions and the sidebar toggle */
.kultapp #sidebar,
.kultapp #main-content .header-bar > .cell.end {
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
