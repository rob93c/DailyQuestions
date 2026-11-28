<script setup lang="ts">
import { computed, inject, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import { DateTime } from 'luxon';

const theme = inject('theme');
const { t, d, locale } = useI18n();

const getToday = () => DateTime.now().startOf('day');

const getIntro = (dateTime: DateTime) => {
  const today = getToday();
  if (dateTime > today) {
    return t('futureQuestion', { date: d(dateTime.toJSDate(), 'long') });
  } else if (dateTime < today) {
    return t('pastQuestion', { date: d(dateTime.toJSDate(), 'long') });
  } else {
    return t('todayQuestion');
  }
};

let intro = ref(getIntro(getToday()));

const loadQuestion = (dateTime: DateTime) => {
  intro.value = getIntro(dateTime);
  return t(`questions.${dateTime.month}.${dateTime.day}`);
};

let dailyQuestion = ref(loadQuestion(getToday()));
let customDate = ref<string>(getToday().toFormat('yyyy-MM-dd'));
let selectedDate = ref<DateTime>(getToday());
const previousDay = computed(() => selectedDate.value.minus({ days: 1 }));
const nextDay = computed(() => selectedDate.value.plus({ days: 1 }));

const handleChange = () => {
  const dateTime = DateTime.fromISO(customDate.value).startOf('day');
  if (!dateTime.isValid) {
    return;
  }

  selectedDate.value = dateTime;
  dailyQuestion.value = loadQuestion(selectedDate.value);
  totalDays.value = getDaysInYear(selectedDate.value);
};

const getDaysInYear = (dateTime: DateTime) => {
  return dateTime.isInLeapYear ? 366 : 365;
};

let totalDays = ref(getDaysInYear(getToday()));

const refreshContent = (dateTime: DateTime) => {
  dailyQuestion.value = loadQuestion(dateTime);
  totalDays.value = getDaysInYear(dateTime);
  selectedDate.value = dateTime;
  customDate.value = dateTime.toFormat('yyyy-MM-dd');
};

watch(locale, () => {
  dailyQuestion.value = loadQuestion(selectedDate.value);
});

let lastKnownToday = ref(getToday());

const onVisible = () => {
  if (document.visibilityState === 'visible') {
    const today = getToday();
    if (!lastKnownToday.value.hasSame(today, 'day') && selectedDate.value.hasSame(lastKnownToday.value, 'day')) {
      refreshContent(today);
    }

    lastKnownToday.value = today;
  }
};

onMounted(() => {
  document.addEventListener('visibilitychange', onVisible);
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisible);
});
</script>

<template>
  <h1>{{ totalDays }} questions</h1>

  <div class="question">
    <p>{{ intro }}</p>
    <h2><i><q>{{ dailyQuestion }}</q></i></h2>
    <br>
  </div>

  <div class="form-container">
    <form @change="handleChange">
      <div class="date-selector">
        <label for="date">{{ $t('specificDate') }}</label>
        <input type="date" id="date" v-model="customDate" required>
      </div>

      <div class="button-row">
        <button :class="['btn', theme]" type="button"
                :aria-label="$t('previousDay')"
                :title="$t('previousDay')"
                @click="refreshContent(previousDay)">&lt;
        </button>
        <button :class="['btn', theme]" type="button"
                @click="refreshContent(getToday())">{{ $t('today') }}
        </button>
        <button :class="['btn', theme]" type="button"
                :aria-label="$t('nextDay')"
                :title="$t('nextDay')"
                @click="refreshContent(nextDay)">&gt;
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.form-container {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 20vh;
}

form {
  display: flex;
  flex-direction: column;
  gap: 2em;
}

.button-row {
  display: flex;
  justify-content: center;
  gap: 1em;
}

button {
  align-self: auto;
}

/*noinspection CssUnusedSymbol*/
.btn.dark {
  background-color: #333;
  color: #ffffff;
}

/*noinspection CssUnusedSymbol*/
.btn.light {
  background-color: #c9c9c9;
  color: #000000;
}
</style>
