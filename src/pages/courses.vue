<template>
  <v-container max-width="1100">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">
          {{ t('courses.title') }}
        </h1>

        <p class="text-body-2 text-medium-emphasis mt-1">
          {{ t('courses.subtitle', { count: store.courses.length }) }}
        </p>
      </div>

      <div class="d-flex flex-wrap align-center ga-2">
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          variant="flat"
          @click="openCreateModal"
        >
          {{ t('courses.addCourse') }}
        </v-btn>

        <v-btn
          color="primary"
          prepend-icon="mdi-refresh"
          variant="tonal"
          @click="regenerateCourses"
        >
          {{ t('courses.regenerate') }}
        </v-btn>
      </div>
    </div>

    <v-alert
      v-if="selectedCourse"
      class="mb-4"
      color="primary"
      density="comfortable"
      icon="mdi-link-variant"
      variant="tonal"
    >
      <div class="d-flex flex-wrap align-center justify-space-between ga-2">
        <span>{{ t('courses.selectedFilter', { name: selectedCourse.name }) }}</span>

        <v-btn
          color="primary"
          size="small"
          variant="text"
          @click="clearSelectedCourse"
        >
          {{ t('courses.showAll') }}
        </v-btn>
      </div>
    </v-alert>

    <v-card rounded="lg" variant="outlined">
      <v-card-title class="d-flex flex-wrap align-center ga-4 pa-4">
        <v-text-field
          v-model="search"
          clearable
          density="compact"
          hide-details
          :label="t('courses.search')"
          prepend-inner-icon="mdi-magnify"
          single-line
          variant="outlined"
        />
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="displayedCourses"
        :items-per-page="10"
        :items-per-page-options="[10, 15, 20]"
        :search="search"
      >
        <template #item.description="{ item }">
          <v-tooltip location="top" max-width="480" :text="item.description">
            <template #activator="{ props }">
              <div v-bind="props" class="course-description">
                {{ item.description }}
              </div>
            </template>
          </v-tooltip>
        </template>

        <template #item.actions="{ item }">
          <v-menu>
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                :aria-label="t('courses.actions.menu')"
                icon="mdi-dots-vertical"
                size="small"
                variant="text"
              />
            </template>

            <v-list density="compact">
              <v-list-item
                prepend-icon="mdi-account-group-outline"
                :title="t('courses.actions.viewUsers')"
                @click="openUsersModal(item)"
              />

              <v-list-item
                prepend-icon="mdi-pencil-outline"
                :title="t('courses.actions.editCourse')"
                @click="openEditModal(item)"
              />

              <v-list-item
                base-color="error"
                prepend-icon="mdi-delete-outline"
                :title="t('courses.actions.deleteCourse')"
                @click="handleDeleteCourse(item)"
              />
            </v-list>
          </v-menu>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="courseFormDialog" max-width="560">
      <v-card rounded="lg">
        <v-card-title class="pa-4 text-h6 font-weight-bold">
          {{ isEditing ? t('courses.createModal.editTitle') : t('courses.createModal.title') }}
        </v-card-title>

        <v-divider />

        <v-form ref="courseFormRef" @submit.prevent="submitCourseForm">
          <v-card-text class="d-flex flex-column ga-4 pa-4">
            <v-text-field
              v-model="form.name"
              autofocus
              :label="t('courses.createModal.nameLabel')"
              :rules="[requiredRule]"
              variant="outlined"
            />

            <v-textarea
              v-model="form.description"
              :label="t('courses.createModal.descriptionLabel')"
              rows="3"
              :rules="[requiredRule]"
              variant="outlined"
            />
          </v-card-text>

          <v-divider />

          <v-card-actions class="pa-4">
            <v-spacer />

            <v-btn variant="text" @click="closeCourseFormModal">
              {{ t('courses.createModal.cancel') }}
            </v-btn>

            <v-btn color="primary" type="submit" variant="flat">
              {{ isEditing ? t('courses.createModal.update') : t('courses.createModal.save') }}
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="usersDialog" max-width="760">
      <v-card v-if="activeCourse" rounded="lg">
        <v-card-title class="d-flex align-center justify-space-between ga-2 pa-4">
          <div class="d-flex flex-column">
            <span class="text-h6 font-weight-bold">{{ t('courses.modal.title') }}</span>
            <span class="text-body-2 text-medium-emphasis">{{ activeCourse.name }}</span>
          </div>

          <v-chip color="primary" size="small" variant="tonal">
            {{ t('courses.modal.total', { count: activeCourseUsers.length }) }}
          </v-chip>
        </v-card-title>

        <v-divider />

        <v-card-text class="pa-4">
          <p class="text-body-2 text-medium-emphasis mb-4">
            {{ activeCourse.description }}
          </p>

          <v-alert
            v-if="activeCourseUsers.length === 0"
            density="comfortable"
            icon="mdi-information-outline"
            variant="tonal"
          >
            {{ t('courses.modal.empty') }}
          </v-alert>

          <v-sheet v-else border class="pa-4" rounded="lg">
            <v-table density="comfortable">
              <thead>
                <tr>
                  <th>{{ t('users.headers.username') }}</th>
                  <th>{{ t('users.headers.fullName') }}</th>
                  <th>{{ t('users.headers.birthDate') }}</th>
                  <th>{{ t('users.headers.email') }}</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="user in activeCourseUsers" :key="user.id">
                  <td>{{ user.username }}</td>
                  <td>{{ user.fullName }}</td>
                  <td>{{ user.birthDate }}</td>

                  <td>
                    <a class="text-primary text-decoration-none" :href="`mailto:${user.email}`">
                      {{ user.email }}
                    </a>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-sheet>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn color="primary" variant="tonal" @click="usersDialog = false">
            {{ t('courses.modal.close') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRoute, useRouter } from 'vue-router'
  import { type CourseRecord, useMockDataStore } from '@/stores/mockData'

  interface VFormInstance {
    validate: () => Promise<{ valid: boolean }>
    resetValidation: () => void
  }

  const { t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const store = useMockDataStore()

  const search = ref('')
  const courseFormDialog = ref(false)
  const courseFormRef = ref<VFormInstance | null>(null)
  const editingCourseId = ref<number | null>(null)
  const form = reactive({
    name: '',
    description: '',
  })

  const isEditing = computed(() => editingCourseId.value !== null)

  const usersDialog = ref(false)
  const activeCourseId = ref<number | null>(null)

  const headers = computed(() => [
    { title: t('courses.headers.name'), key: 'name', width: '28%' },
    { title: t('courses.headers.description'), key: 'description', width: '62%' },
    { title: t('courses.headers.actions'), key: 'actions', align: 'end' as const, sortable: false, width: '10%' },
  ])

  const selectedCourseId = computed(() => {
    const raw = Array.isArray(route.query.courseId) ? route.query.courseId[0] : route.query.courseId
    const parsed = Number(raw)
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null
  })

  const selectedCourse = computed(() =>
    selectedCourseId.value ? store.coursesById.get(selectedCourseId.value) ?? null : null,
  )

  const displayedCourses = computed(() =>
    selectedCourse.value ? [selectedCourse.value] : store.courses,
  )

  const activeCourse = computed(() =>
    activeCourseId.value ? store.coursesById.get(activeCourseId.value) ?? null : null,
  )

  const activeCourseUsers = computed(() =>
    activeCourseId.value ? store.usersByCourseId.get(activeCourseId.value) ?? [] : [],
  )

  function requiredRule (value: string) {
    return value.trim().length > 0 || t('courses.createModal.requiredError')
  }

  function resetCourseForm () {
    form.name = ''
    form.description = ''
    courseFormRef.value?.resetValidation()
  }

  function openCreateModal () {
    editingCourseId.value = null
    resetCourseForm()
    courseFormDialog.value = true
  }

  function openEditModal (course: CourseRecord) {
    editingCourseId.value = course.id
    form.name = course.name
    form.description = course.description
    courseFormRef.value?.resetValidation()
    courseFormDialog.value = true
  }

  function closeCourseFormModal () {
    courseFormDialog.value = false
    editingCourseId.value = null
    resetCourseForm()
  }

  async function submitCourseForm () {
    const result = await courseFormRef.value?.validate()
    if (!result?.valid) {
      return
    }
    if (editingCourseId.value === null) {
      store.addCourse({
        name: form.name,
        description: form.description,
      })
    } else {
      store.updateCourse(editingCourseId.value, {
        name: form.name,
        description: form.description,
      })
    }
    closeCourseFormModal()
  }

  function openUsersModal (course: CourseRecord) {
    activeCourseId.value = course.id
    usersDialog.value = true
  }

  function handleDeleteCourse (course: CourseRecord) {
    store.deleteCourse(course.id)
    if (editingCourseId.value === course.id) {
      closeCourseFormModal()
    }
    if (activeCourseId.value === course.id) {
      usersDialog.value = false
      activeCourseId.value = null
    }
    if (selectedCourseId.value === course.id) {
      clearSelectedCourse()
    }
  }

  function clearSelectedCourse () {
    router.replace({ name: 'courses' })
  }

  function regenerateCourses () {
    store.regenerateCourses()
  }
</script>

<style scoped>
  .course-description {
    max-width: 520px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
