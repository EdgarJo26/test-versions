<template>
  <v-app>
    <v-app-bar density="comfortable" flat>
      <v-container class="d-flex align-center ga-2" max-width="1100">
        <v-app-bar-title class="font-weight-bold">
          test-versions
        </v-app-bar-title>

        <v-spacer />

        <v-btn prepend-icon="mdi-home-outline" to="/" variant="text">
          {{ t('nav.home') }}
        </v-btn>

        <v-btn prepend-icon="mdi-account-group-outline" to="/users" variant="text">
          {{ t('nav.users') }}
        </v-btn>

        <v-btn prepend-icon="mdi-book-open-variant-outline" to="/courses" variant="text">
          {{ t('nav.courses') }}
        </v-btn>

        <v-btn prepend-icon="mdi-shield-key-outline" to="/permissions" variant="text">
          {{ t('nav.permissions') }}
        </v-btn>

        <v-menu>
          <template #activator="{ props }">
            <v-btn
              v-bind="props"
              append-icon="mdi-chevron-down"
              :aria-label="t('nav.language')"
              prepend-icon="mdi-translate"
              variant="tonal"
            >
              {{ currentLocaleOption.shortLabel }}
            </v-btn>
          </template>

          <v-list density="compact" min-width="150">
            <v-list-item
              v-for="option in SUPPORTED_LOCALES"
              :key="option.code"
              :active="locale === option.code"
              color="primary"
              @click="selectLocale(option.code)"
            >
              <v-list-item-title>{{ option.label }}</v-list-item-title>

              <template v-if="locale === option.code" #append>
                <v-icon icon="mdi-check" size="small" />
              </template>
            </v-list-item>
          </v-list>
        </v-menu>
      </v-container>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script lang="ts" setup>
  import { computed, watchEffect } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useLocale } from 'vuetify'
  import {
    LOCALE_STORAGE_KEY,
    type LocaleCode,
    SUPPORTED_LOCALES,
  } from '@/plugins/i18n'

  const { locale, t } = useI18n()
  const { current: vuetifyLocale } = useLocale()

  const currentLocaleOption = computed(() =>
    SUPPORTED_LOCALES.find(option => option.code === locale.value) ?? SUPPORTED_LOCALES[0]!,
  )

  function selectLocale (code: LocaleCode) {
    locale.value = code
    vuetifyLocale.value = code
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, code)
    }
  }

  watchEffect(() => {
    vuetifyLocale.value = locale.value
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale.value
    }
  })
</script>
