<template>
  <v-app>
    <v-app-bar density="comfortable" flat>
      <v-container class="d-flex align-center ga-2" max-width="1100">
        <v-app-bar-title class="font-weight-bold">
          test-versions
        </v-app-bar-title>

        <v-spacer />

        <v-btn prepend-icon="mdi-home-outline" to="/" variant="text">
          Inicio
        </v-btn>

        <v-btn prepend-icon="mdi-account-group-outline" to="/users" variant="text">
          Usuarios
        </v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<script lang="ts" setup>
  //
</script>
