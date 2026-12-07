export default {
  nav: {
    home: 'Inicio',
    users: 'Usuarios',
    language: 'Idioma',
  },
  home: {
    welcome: 'Bienvenido a',
    getStarted: 'Comenzar',
    subtitlePrefix: 'Cambia esta página actualizando',
    subtitleIn: 'en',
    links: {
      docsTitle: 'Documentación',
      docsSubtitle: 'Aprende todo sobre Vuetify en nuestra documentación.',
      featuresTitle: 'Características',
      featuresSubtitle: 'Explora las características disponibles del framework.',
      componentsTitle: 'Componentes',
      componentsSubtitle: 'Descubre componentes en el Explorador de API.',
      communityTitle: 'Comunidad',
      communitySubtitle: 'Conecta con desarrolladores de Vuetify.',
    },
  },
  users: {
    title: 'Usuarios de prueba',
    subtitle: 'Listado de {count} registros generados con lorem-ipsum para pruebas.',
    regenerate: 'Regenerar datos',
    search: 'Buscar usuario...',
    headers: {
      firstName: 'Nombre',
      lastName: 'Apellido',
      birthDate: 'Fecha de nacimiento',
      email: 'Correo',
    },
  },
} as const
