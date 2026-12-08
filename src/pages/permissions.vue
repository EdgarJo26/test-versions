<template>
  <v-container max-width="1100">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">
          {{ t('permissions.title') }}
        </h1>

        <p class="text-body-2 text-medium-emphasis mt-1">
          {{ t('permissions.subtitle', { count: store.permissions.length, active: activeCount }) }}
        </p>
      </div>

      <div class="d-flex flex-wrap align-center ga-2">
        <v-btn
          color="primary"
          prepend-icon="mdi-plus"
          variant="flat"
          @click="openCreateModal"
        >
          {{ t('permissions.addPermission') }}
        </v-btn>

        <v-btn
          color="primary"
          prepend-icon="mdi-refresh"
          variant="tonal"
          @click="resetPermissions"
        >
          {{ t('permissions.reset') }}
        </v-btn>
      </div>
    </div>

    <v-card rounded="lg" variant="outlined">
      <v-card-title class="d-flex flex-wrap align-center ga-4 pa-4">
        <v-text-field
          v-model="search"
          class="flex-grow-1"
          clearable
          density="compact"
          hide-details
          :label="t('permissions.search')"
          min-width="240"
          prepend-inner-icon="mdi-magnify"
          single-line
          variant="outlined"
        />

        <v-select
          v-model="selectedModule"
          clearable
          density="compact"
          hide-details
          :items="moduleOptions"
          :label="t('permissions.moduleFilter')"
          max-width="240"
          min-width="200"
          variant="outlined"
        />
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="filteredPermissions"
        :items-per-page="10"
        :items-per-page-options="[10, 15, 25]"
        :search="search"
      >
        <template #item.code="{ item }">
          <v-chip class="permission-code" label size="small" variant="tonal">
            {{ item.code }}
          </v-chip>
        </template>

        <template #item.moduleLabel="{ item }">
          <v-chip
            :color="moduleColor(item.module)"
            size="small"
            variant="tonal"
          >
            {{ item.moduleLabel }}
          </v-chip>
        </template>

        <template #item.description="{ item }">
          <v-tooltip location="top" max-width="460" :text="item.description">
            <template #activator="{ props }">
              <div v-bind="props" class="permission-description">
                {{ item.description }}
              </div>
            </template>
          </v-tooltip>
        </template>

        <template #item.active="{ item }">
          <v-switch
            color="success"
            density="compact"
            hide-details
            inset
            :label="item.active ? t('permissions.status.active') : t('permissions.status.inactive')"
            :model-value="item.active"
            @update:model-value="value => handleTogglePermission(item.id, Boolean(value))"
          />
        </template>

        <template #item.actions="{ item }">
          <v-menu>
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                :aria-label="t('permissions.actions.menu')"
                icon="mdi-dots-vertical"
                size="small"
                variant="text"
              />
            </template>

            <v-list density="compact">
              <v-list-item
                prepend-icon="mdi-eye-outline"
                :title="t('permissions.actions.viewPermission')"
                @click="openViewModal(item)"
              />

              <v-list-item
                prepend-icon="mdi-pencil-outline"
                :title="t('permissions.actions.editPermission')"
                @click="openEditModal(item)"
              />

              <v-list-item
                base-color="error"
                prepend-icon="mdi-delete-outline"
                :title="t('permissions.actions.deletePermission')"
                @click="handleDeletePermission(item)"
              />
            </v-list>
          </v-menu>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="permissionFormDialog" max-width="720">
      <v-card rounded="lg">
        <v-card-title class="pa-4 text-h6 font-weight-bold">
          {{ isEditing ? t('permissions.formModal.editTitle') : t('permissions.formModal.title') }}
        </v-card-title>

        <v-divider />

        <v-form ref="permissionFormRef" @submit.prevent="submitPermissionForm">
          <v-card-text class="d-flex flex-column ga-4 pa-4">
            <v-text-field
              v-model="form.code"
              autofocus
              :label="t('permissions.formModal.codeLabel')"
              :placeholder="t('permissions.formModal.codePlaceholder')"
              :rules="[requiredRule, codeFormatRule, codeUniqueRule]"
              variant="outlined"
            />

            <v-text-field
              v-model="form.name"
              :label="t('permissions.formModal.nameLabel')"
              :rules="[requiredRule]"
              variant="outlined"
            />

            <v-select
              v-model="form.module"
              :items="moduleOptions"
              :label="t('permissions.formModal.moduleLabel')"
              :rules="[requiredRule]"
              variant="outlined"
            />

            <v-textarea
              v-model="form.description"
              :label="t('permissions.formModal.descriptionLabel')"
              rows="3"
              :rules="[requiredRule]"
              variant="outlined"
            />

            <v-switch
              v-model="form.active"
              color="success"
              hide-details
              inset
              :label="t('permissions.formModal.activeLabel')"
            />
          </v-card-text>

          <v-divider />

          <v-card-actions class="pa-4">
            <v-spacer />

            <v-btn variant="text" @click="closePermissionFormModal">
              {{ t('permissions.formModal.cancel') }}
            </v-btn>

            <v-btn color="primary" type="submit" variant="flat">
              {{ isEditing ? t('permissions.formModal.update') : t('permissions.formModal.save') }}
            </v-btn>
          </v-card-actions>
        </v-form>
      </v-card>
    </v-dialog>

    <v-dialog v-model="viewPermissionDialog" max-width="720">
      <v-card v-if="activePermission" rounded="lg">
        <v-card-title class="d-flex align-center justify-space-between ga-2 pa-4">
          <div class="d-flex flex-column">
            <span class="text-h6 font-weight-bold">{{ t('permissions.viewModal.title') }}</span>
            <span class="text-body-2 text-medium-emphasis">{{ activePermission.name }}</span>
          </div>

          <v-chip
            :color="activePermission.active ? 'success' : undefined"
            size="small"
            variant="tonal"
          >
            {{ activePermission.active ? t('permissions.status.active') : t('permissions.status.inactive') }}
          </v-chip>
        </v-card-title>

        <v-divider />

        <v-card-text class="d-flex flex-column ga-4 pa-4">
          <v-row>
            <v-col cols="12" sm="6">
              <div class="text-caption text-medium-emphasis mb-1">
                {{ t('permissions.headers.code') }}
              </div>

              <v-chip class="permission-code" label size="small" variant="tonal">
                {{ activePermission.code }}
              </v-chip>
            </v-col>

            <v-col cols="12" sm="6">
              <div class="text-caption text-medium-emphasis mb-1">
                {{ t('permissions.headers.module') }}
              </div>

              <v-chip
                :color="moduleColor(activePermission.module)"
                size="small"
                variant="tonal"
              >
                {{ t(`permissions.modules.${activePermission.module}`) }}
              </v-chip>
            </v-col>

            <v-col cols="12">
              <div class="text-caption text-medium-emphasis mb-1">
                {{ t('permissions.headers.name') }}
              </div>

              <div class="text-body-1 font-weight-medium">
                {{ activePermission.name }}
              </div>
            </v-col>

            <v-col cols="12">
              <div class="text-caption text-medium-emphasis mb-1">
                {{ t('permissions.headers.description') }}
              </div>

              <div class="text-body-2">
                {{ activePermission.description }}
              </div>
            </v-col>
          </v-row>
        </v-card-text>

        <v-divider />

        <v-card-actions class="pa-4">
          <v-spacer />

          <v-btn
            prepend-icon="mdi-pencil-outline"
            variant="text"
            @click="editFromViewModal"
          >
            {{ t('permissions.viewModal.edit') }}
          </v-btn>

          <v-btn color="primary" variant="tonal" @click="closeViewModal">
            {{ t('permissions.viewModal.close') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref } from 'vue'
  import { useI18n } from 'vue-i18n'
  import {
    type PermissionModule,
    type PermissionRecord,
    useMockDataStore,
  } from '@/stores/mockData'

  interface VFormInstance {
    validate: () => Promise<{ valid: boolean }>
    resetValidation: () => void
  }

  const MODULE_COLORS: Record<PermissionModule, string> = {
    users: 'primary',
    courses: 'secondary',
    permissions: 'warning',
    reports: 'info',
  }

  const CODE_PATTERN = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/

  const { t } = useI18n()
  const store = useMockDataStore()

  const search = ref('')
  const selectedModule = ref<PermissionModule | null>(null)
  const permissionFormDialog = ref(false)
  const permissionFormRef = ref<VFormInstance | null>(null)
  const editingPermissionId = ref<number | null>(null)
  const viewPermissionDialog = ref(false)
  const activePermissionId = ref<number | null>(null)

  const form = reactive<{
    code: string
    name: string
    module: PermissionModule
    description: string
    active: boolean
  }>({
    code: '',
    name: '',
    module: 'users',
    description: '',
    active: true,
  })

  const isEditing = computed(() => editingPermissionId.value !== null)

  const activePermission = computed(() =>
    activePermissionId.value === null
      ? null
      : store.permissions.find(permission => permission.id === activePermissionId.value) ?? null,
  )

  const activeCount = computed(() =>
    store.permissions.filter(permission => permission.active).length,
  )

  const moduleOptions = computed(() => [
    { title: t('permissions.modules.users'), value: 'users' as const },
    { title: t('permissions.modules.courses'), value: 'courses' as const },
    { title: t('permissions.modules.permissions'), value: 'permissions' as const },
    { title: t('permissions.modules.reports'), value: 'reports' as const },
  ])

  const headers = computed(() => [
    { title: t('permissions.headers.code'), key: 'code', width: '16%' },
    { title: t('permissions.headers.name'), key: 'name', width: '18%' },
    { title: t('permissions.headers.module'), key: 'moduleLabel', width: '13%' },
    { title: t('permissions.headers.description'), key: 'description', width: '31%' },
    { title: t('permissions.headers.status'), key: 'active', width: '14%' },
    { title: t('permissions.headers.actions'), key: 'actions', align: 'end' as const, sortable: false, width: '8%' },
  ])

  const filteredPermissions = computed(() =>
    store.permissions
      .filter(permission =>
        selectedModule.value === null || permission.module === selectedModule.value,
      )
      .map(permission => ({
        ...permission,
        moduleLabel: t(`permissions.modules.${permission.module}`),
      })),
  )

  function moduleColor (module: PermissionModule): string {
    return MODULE_COLORS[module]
  }

  function requiredRule (value: string) {
    return value.trim().length > 0 || t('permissions.formModal.requiredError')
  }

  function codeFormatRule (value: string) {
    return CODE_PATTERN.test(value.trim()) || t('permissions.formModal.codeFormatError')
  }

  function codeUniqueRule (value: string) {
    const normalized = value.trim().toLowerCase()
    const duplicate = store.permissions.some(permission =>
      permission.code.toLowerCase() === normalized
      && permission.id !== editingPermissionId.value,
    )
    return !duplicate || t('permissions.formModal.codeDuplicateError')
  }

  function resetPermissionForm () {
    form.code = ''
    form.name = ''
    form.module = 'users'
    form.description = ''
    form.active = true
    permissionFormRef.value?.resetValidation()
  }

  function openCreateModal () {
    editingPermissionId.value = null
    resetPermissionForm()
    permissionFormDialog.value = true
  }

  function openEditModal (permission: PermissionRecord) {
    editingPermissionId.value = permission.id
    form.code = permission.code
    form.name = permission.name
    form.module = permission.module
    form.description = permission.description
    form.active = permission.active
    permissionFormRef.value?.resetValidation()
    permissionFormDialog.value = true
  }

  function closePermissionFormModal () {
    permissionFormDialog.value = false
    editingPermissionId.value = null
    resetPermissionForm()
  }

  function openViewModal (permission: PermissionRecord) {
    activePermissionId.value = permission.id
    viewPermissionDialog.value = true
  }

  function closeViewModal () {
    viewPermissionDialog.value = false
    activePermissionId.value = null
  }

  function editFromViewModal () {
    if (!activePermission.value) {
      return
    }
    const target = activePermission.value
    closeViewModal()
    openEditModal(target)
  }

  async function submitPermissionForm () {
    const result = await permissionFormRef.value?.validate()
    if (!result?.valid) {
      return
    }
    const payload = {
      code: form.code,
      name: form.name,
      module: form.module,
      description: form.description,
      active: form.active,
    }
    if (editingPermissionId.value === null) {
      store.addPermission(payload)
    } else {
      store.updatePermission(editingPermissionId.value, payload)
    }
    closePermissionFormModal()
  }

  function handleTogglePermission (permissionId: number, active: boolean) {
    store.togglePermission(permissionId, active)
  }

  function handleDeletePermission (permission: PermissionRecord) {
    store.deletePermission(permission.id)
    if (editingPermissionId.value === permission.id) {
      closePermissionFormModal()
    }
    if (activePermissionId.value === permission.id) {
      closeViewModal()
    }
  }

  function resetPermissions () {
    store.resetPermissions()
    if (activePermissionId.value !== null && !activePermission.value) {
      closeViewModal()
    }
  }
</script>

<style scoped>
  .permission-code {
    font-family: 'Roboto Mono', monospace;
  }

  .permission-description {
    max-width: 340px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
