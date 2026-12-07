<template>
  <v-container max-width="1100">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">
          {{ t('users.title') }}
        </h1>

        <p class="text-body-2 text-medium-emphasis mt-1">
          {{ t('users.subtitle', { count: userRows.length }) }}
        </p>
      </div>

      <v-btn
        color="primary"
        prepend-icon="mdi-refresh"
        variant="tonal"
        @click="regenerateUsers"
      >
        {{ t('users.regenerate') }}
      </v-btn>
    </div>

    <v-card rounded="lg" variant="outlined">
      <v-card-title class="d-flex flex-wrap align-center ga-4 pa-4">
        <v-text-field
          v-model="search"
          clearable
          density="compact"
          hide-details
          :label="t('users.search')"
          prepend-inner-icon="mdi-magnify"
          single-line
          variant="outlined"
        />
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="userRows"
        :items-per-page="10"
        :items-per-page-options="[10, 15, 30]"
        :search="search"
      >
        <template #item.email="{ item }">
          <a class="text-primary text-decoration-none" :href="`mailto:${item.email}`">
            {{ item.email }}
          </a>
        </template>

        <template #item.courseName="{ item }">
          <router-link
            v-if="item.courseId !== null && item.courseName"
            class="d-inline-flex align-center ga-1 text-primary text-decoration-none font-weight-medium"
            :to="{ name: 'courses', query: { courseId: String(item.courseId) } }"
          >
            <v-icon icon="mdi-book-open-variant-outline" size="small" />
            <span>{{ item.courseName }}</span>
          </router-link>
        </template>
      </v-data-table>
    </v-card>
  </v-container>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useMockDataStore } from '@/stores/mockData'

  const { t } = useI18n()
  const store = useMockDataStore()

  const search = ref('')

  const headers = computed(() => [
    { title: t('users.headers.username'), key: 'username' },
    { title: t('users.headers.fullName'), key: 'fullName' },
    { title: t('users.headers.birthDate'), key: 'birthDate' },
    { title: t('users.headers.email'), key: 'email' },
    { title: t('users.headers.course'), key: 'courseName' },
  ])

  const userRows = computed(() =>
    store.users.map(user => ({
      ...user,
      courseName: user.courseId === null ? '' : (store.coursesById.get(user.courseId)?.name ?? ''),
    })),
  )

  function regenerateUsers () {
    store.regenerateUsers()
  }
</script>
