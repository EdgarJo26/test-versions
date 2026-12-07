/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Composables
import { createVuetify } from 'vuetify'
import { en, es } from 'vuetify/locale'
import { getInitialLocale } from './i18n'
// Styles
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  locale: {
    locale: getInitialLocale(),
    fallback: 'es',
    messages: {
      es,
      en,
    },
  },
  theme: {
    defaultTheme: 'system',
  },
})
