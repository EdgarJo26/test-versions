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

const USERS_COUNT = 30
const COURSES_COUNT = 20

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

  return {
    courses,
    users,
    coursesById,
    usersByCourseId,
    addCourse,
    updateCourse,
    deleteCourse,
    regenerateUsers,
    regenerateCourses,
  }
})
