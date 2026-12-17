import {defineInterface} from '@directus/extensions-sdk';
import InterfaceComponent from './interface.vue';

export default defineInterface({
  id: 'select-enum',
  name: 'Enum Dropdown',
  icon: 'arrow_drop_down_circle',
  description: 'Dropdown with the values of a PostgreSQL enum column',
  component: InterfaceComponent,
  // Directus reports Postgres enum columns as "unknown"
  types: ['unknown', 'string'],
  options: [
    {
      field: 'allowNone',
      name: 'Allow None',
      type: 'boolean',
      meta: {
        width: 'half',
        interface: 'boolean',
        options: {label: 'Allow clearing the value'},
      },
      schema: {default_value: false},
    },
  ],
});
