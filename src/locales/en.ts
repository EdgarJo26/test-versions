export default {
  nav: {
    home: 'Home',
    users: 'Users',
    language: 'Language',
  },
  home: {
    welcome: 'Welcome to',
    getStarted: 'Get started',
    subtitlePrefix: 'Change this page by updating',
    subtitleIn: 'in',
    links: {
      docsTitle: 'Documentation',
      docsSubtitle: 'Learn about all things Vuetify in our documentation.',
      featuresTitle: 'Features',
      featuresSubtitle: 'Explore available framework Features.',
      componentsTitle: 'Components',
      componentsSubtitle: 'Discover components in the API Explorer.',
      communityTitle: 'Community',
      communitySubtitle: 'Connect with Vuetify developers.',
    },
  },
  users: {
    title: 'Test Users',
    subtitle: 'List of {count} records generated with lorem-ipsum for testing.',
    regenerate: 'Regenerate data',
    search: 'Search user...',
    headers: {
      firstName: 'First Name',
      lastName: 'Last Name',
      birthDate: 'Birth Date',
      email: 'Email',
    },
  },
} as const
