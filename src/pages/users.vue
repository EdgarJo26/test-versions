<template>
  <v-container max-width="1100">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">
          {{ t('users.title') }}
        </h1>

        <p class="text-body-2 text-medium-emphasis mt-1">
          {{ t('users.subtitle', { count: users.length }) }}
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
        :items="users"
        :items-per-page="10"
        :items-per-page-options="[10, 15, 30]"
        :search="search"
      >
        <template #item.email="{ item }">
          <a class="text-primary text-decoration-none" :href="`mailto:${item.email}`">
            {{ item.email }}
          </a>
        </template>
      </v-data-table>
    </v-card>
  </v-container>
</template>

<script lang="ts" setup>
  import { LoremIpsum } from 'lorem-ipsum'
  import { computed, ref } from 'vue'
  import { useI18n } from 'vue-i18n'

  interface UserRecord {
    id: number
    username: string
    fullName: string
    birthDate: string
    email: string
  }

  const USERS_COUNT = 30

  const { t } = useI18n()

  const headers = computed(() => [
    { title: t('users.headers.username'), key: 'username' },
    { title: t('users.headers.fullName'), key: 'fullName' },
    { title: t('users.headers.birthDate'), key: 'birthDate' },
    { title: t('users.headers.email'), key: 'email' },
  ])

  const lorem = new LoremIpsum()

  function capitalize (word: string): string {
    const clean = word.replace(/[^a-z]/gi, '').toLowerCase()
    return clean.charAt(0).toUpperCase() + clean.slice(1)
  }

  function generateBirthDate (): string {
    const year = lorem.generator.generateRandomInteger(1965, 2005)
    const month = lorem.generator.generateRandomInteger(1, 12)
    const maxDay = new Date(year, month, 0).getDate()
    const day = lorem.generator.generateRandomInteger(1, maxDay)
    const mm = String(month).padStart(2, '0')
    const dd = String(day).padStart(2, '0')
    return `${dd}/${mm}/${year}`
  }

  function generateUsers (count: number): UserRecord[] {
    return Array.from({ length: count }, (_, index) => {
      const firstName = capitalize(lorem.generateWords(1))
      const lastName = capitalize(lorem.generateWords(1))
      const domain = lorem.generateWords(1).replace(/[^a-z]/gi, '').toLowerCase() || 'example'
      const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index + 1}`
      const email = `${username}@${domain}.com`

      return {
        id: index + 1,
        username,
        fullName: `${lastName}, ${firstName}`,
        birthDate: generateBirthDate(),
        email,
      }
    })
  }

  const search = ref('')
  const users = ref<UserRecord[]>(generateUsers(USERS_COUNT))

  function regenerateUsers () {
    users.value = generateUsers(USERS_COUNT)
  }
</script>
