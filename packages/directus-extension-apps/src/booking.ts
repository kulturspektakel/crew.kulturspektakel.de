import {defineModule} from '@directus/extensions-sdk';
import ModuleComponent from './app.vue';

export default defineModule({
  id: 'booking',
  name: 'Booking',
  icon: 'music_note',
  routes: [
    {
      // booking.vue redirects to the latest event once events are loaded
      path: '',
      component: ModuleComponent,
    },
    {
      path: ':feature',
      component: ModuleComponent,
      props: (route) => ({
        feature: route.params.feature,
      }),
    },
  ],
});
