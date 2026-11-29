<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useStorage } from '@vueuse/core';
import DailyQuestion from "./components/DailyQuestion.vue";

const { locale } = useI18n();
const storedLocale = useStorage('preferred-locale', locale.value);

watch(locale, (newLocale) => {
  storedLocale.value = newLocale;
});

const theme = ref('dark');
let themeMediaQuery: MediaQueryList | undefined;

const onThemeChange = (event: MediaQueryListEvent) => {
  theme.value = event.matches ? 'dark' : 'light';
};

onMounted(() => {
  if (!window.matchMedia) {
    return;
  }

  themeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  theme.value = themeMediaQuery.matches ? 'dark' : 'light';
  themeMediaQuery.addEventListener('change', onThemeChange);
});

onBeforeUnmount(() => {
  themeMediaQuery?.removeEventListener('change', onThemeChange);
});

provide('theme', theme);

type Locales = {
  [locale: string]: string
};

const localeNames: Locales = {
  "en": "English",
  "it": "Italiano"
};
</script>

<template>
  <div class="app-container">
    <DailyQuestion/>
  </div>

  <div class="logos">
    <a href="https://github.com/rob93c/DailyQuestions" target="_blank">
      <img :src="`/assets/${theme}-github.svg`" :class="['logo', 'github', theme]" alt="GitHub logo"/>
    </a>
  </div>

  <div class="locale-changer">
    <label for="locale-selector">{{ $t('language') }}: </label>
    <select v-model="$i18n.locale" id="locale-selector" name="locale-selector">
      <option v-for="locale in $i18n.availableLocales" :key="`locale-${locale}`" :value="locale">
        {{ localeNames[locale] }}
      </option>
    </select>
  </div>
</template>

<style scoped>
.logo {
  height: 2em;
  padding: 1.5em;
  will-change: filter;
  transition: filter 300ms;
}

/*noinspection CssUnusedSymbol*/
.logo.github.dark:hover {
  filter: drop-shadow(0 0 2em #aeb1b1);
}

/*noinspection CssUnusedSymbol*/
.logo.github.light:hover {
  filter: drop-shadow(0 0 2em #000000);
}
</style>
