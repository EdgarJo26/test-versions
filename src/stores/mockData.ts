import { LoremIpsum } from 'lorem-ipsum'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface CourseRecord {
  id: number
  name: string
  description: string
}

export interface UserRecord {
  id: number
  username: string
  fullName: string
  birthDate: string
  email: string
  courseId: number | null
}

export type PermissionModule = 'users' | 'courses' | 'permissions' | 'reports'

export interface PermissionRecord {
  id: number
  code: string
  name: string
  module: PermissionModule
  description: string
  active: boolean
}

const USERS_COUNT = 30
const COURSES_COUNT = 20

const DEFAULT_PERMISSIONS: Omit<PermissionRecord, 'id'>[] = [
  {
    code: 'users.view',
    name: 'Ver usuarios',
    module: 'users',
    description: 'Permite consultar el listado y el detalle de los usuarios registrados.',
    active: true,
  },
  {
    code: 'users.create',
    name: 'Crear usuarios',
    module: 'users',
    description: 'Permite dar de alta nuevos usuarios dentro de la plataforma.',
    active: true,
  },
  {
    code: 'users.edit',
    name: 'Editar usuarios',
    module: 'users',
    description: 'Permite modificar la información básica y el curso asignado de un usuario.',
    active: true,
  },
  {
    code: 'users.delete',
    name: 'Eliminar usuarios',
    module: 'users',
    description: 'Permite eliminar cuentas de usuario de forma permanente.',
    active: false,
  },
  {
    code: 'courses.view',
    name: 'Ver cursos',
    module: 'courses',
    description: 'Permite visualizar el catálogo de cursos y sus usuarios inscritos.',
    active: true,
  },
  {
    code: 'courses.create',
    name: 'Crear cursos',
    module: 'courses',
    description: 'Permite agregar nuevos cursos al catálogo disponible.',
    active: true,
  },
  {
    code: 'courses.edit',
    name: 'Editar cursos',
    module: 'courses',
    description: 'Permite actualizar el nombre y la descripción de los cursos existentes.',
    active: true,
  },
  {
    code: 'courses.delete',
    name: 'Eliminar cursos',
    module: 'courses',
    description: 'Permite borrar cursos y desvincular a sus usuarios asignados.',
    active: false,
  },
  {
    code: 'permissions.view',
    name: 'Ver permisos',
    module: 'permissions',
    description: 'Permite revisar la matriz y el estado de todos los permisos del sistema.',
    active: true,
  },
  {
    code: 'permissions.manage',
    name: 'Gestionar permisos',
    module: 'permissions',
    description: 'Permite crear, editar, activar, desactivar y eliminar permisos.',
    active: true,
  },
  {
    code: 'reports.export',
    name: 'Exportar reportes',
    module: 'reports',
    description: 'Permite descargar reportes de actividad de usuarios y cursos.',
    active: true,
  },
  {
    code: 'reports.audit',
    name: 'Auditar registros',
    module: 'reports',
    description: 'Permite acceder al historial de cambios y auditoría de seguridad.',
    active: false,
  },
]

function createDefaultPermissions (): PermissionRecord[] {
  return DEFAULT_PERMISSIONS.map((permission, index) => ({
    id: index + 1,
    ...permission,
  }))
}

const lorem = new LoremIpsum({
  sentencesPerParagraph: {
    max: 3,
    min: 2,
  },
  wordsPerSentence: {
    max: 16,
    min: 10,
  },
})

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

function generateCourseName (): string {
  const wordCount = lorem.generator.generateRandomInteger(2, 4)
  return lorem
    .generateWords(wordCount)
    .split(/\s+/)
    .map(word => capitalize(word))
    .join(' ')
}

function generateCourses (count: number): CourseRecord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: generateCourseName(),
    description: lorem.generateSentences(2),
  }))
}

function generateUsers (count: number, courses: CourseRecord[]): UserRecord[] {
  return Array.from({ length: count }, (_, index) => {
    const firstName = capitalize(lorem.generateWords(1))
    const lastName = capitalize(lorem.generateWords(1))
    const domain = lorem.generateWords(1).replace(/[^a-z]/gi, '').toLowerCase() || 'example'
    const username = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index + 1}`
    const email = `${username}@${domain}.com`
    const courseIndex = lorem.generator.generateRandomInteger(0, Math.max(courses.length - 1, 0))
    const courseId = courses[courseIndex]?.id ?? null

    return {
      id: index + 1,
      username,
      fullName: `${lastName}, ${firstName}`,
      birthDate: generateBirthDate(),
      email,
      courseId,
    }
  })
}

export const useMockDataStore = defineStore('mockData', () => {
  const courses = ref<CourseRecord[]>(generateCourses(COURSES_COUNT))
  const users = ref<UserRecord[]>(generateUsers(USERS_COUNT, courses.value))
  const permissions = ref<PermissionRecord[]>(createDefaultPermissions())

  const coursesById = computed(() =>
    new Map(courses.value.map(course => [course.id, course])),
  )

  const usersByCourseId = computed(() => {
    const map = new Map<number, UserRecord[]>()
    for (const user of users.value) {
      if (user.courseId === null) {
        continue
      }
      const list = map.get(user.courseId) ?? []
      list.push(user)
      map.set(user.courseId, list)
    }
    return map
  })

  function addCourse (payload: { name: string, description: string }): CourseRecord {
    const maxId = courses.value.reduce((max, course) => Math.max(max, course.id), 0)
    const newCourse: CourseRecord = {
      id: maxId + 1,
      name: payload.name.trim(),
      description: payload.description.trim(),
    }
    courses.value = [newCourse, ...courses.value]
    return newCourse
  }

  function updateCourse (courseId: number, payload: { name: string, description: string }) {
    courses.value = courses.value.map(course => (
      course.id === courseId
        ? {
            ...course,
            name: payload.name.trim(),
            description: payload.description.trim(),
          }
        : course
    ))
  }

  function deleteCourse (courseId: number) {
    courses.value = courses.value.filter(course => course.id !== courseId)
    users.value = users.value.map(user => (
      user.courseId === courseId
        ? { ...user, courseId: null }
        : user
    ))
  }

  function regenerateUsers () {
    users.value = generateUsers(USERS_COUNT, courses.value)
  }

  function regenerateCourses () {
    const nextCourses = generateCourses(COURSES_COUNT)
    courses.value = nextCourses
    users.value = users.value.map(user => ({
      ...user,
      courseId: nextCourses[lorem.generator.generateRandomInteger(0, nextCourses.length - 1)]?.id ?? null,
    }))
  }

  function addPermission (payload: Omit<PermissionRecord, 'id'>): PermissionRecord {
    const maxId = permissions.value.reduce((max, permission) => Math.max(max, permission.id), 0)
    const newPermission: PermissionRecord = {
      id: maxId + 1,
      code: payload.code.trim(),
      name: payload.name.trim(),
      module: payload.module,
      description: payload.description.trim(),
      active: payload.active,
    }
    permissions.value = [newPermission, ...permissions.value]
    return newPermission
  }

  function updatePermission (permissionId: number, payload: Omit<PermissionRecord, 'id'>) {
    permissions.value = permissions.value.map(permission => (
      permission.id === permissionId
        ? {
            ...permission,
            code: payload.code.trim(),
            name: payload.name.trim(),
            module: payload.module,
            description: payload.description.trim(),
            active: payload.active,
          }
        : permission
    ))
  }

  function togglePermission (permissionId: number, active: boolean) {
    permissions.value = permissions.value.map(permission => (
      permission.id === permissionId
        ? { ...permission, active }
        : permission
    ))
  }

  function deletePermission (permissionId: number) {
    permissions.value = permissions.value.filter(permission => permission.id !== permissionId)
  }

  function resetPermissions () {
    permissions.value = createDefaultPermissions()
  }

  return {
    courses,
    users,
    permissions,
    coursesById,
    usersByCourseId,
    addCourse,
    updateCourse,
    deleteCourse,
    regenerateUsers,
    regenerateCourses,
    addPermission,
    updatePermission,
    togglePermission,
    deletePermission,
    resetPermissions,
  }
})
