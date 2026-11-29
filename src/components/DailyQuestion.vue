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

const parseDate = (value: string | null) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const dateTime = DateTime.fromISO(value);
  return dateTime.isValid && dateTime.toFormat('yyyy-MM-dd') === value
    ? dateTime.startOf('day')
    : null;
};

const loadQuestion = (dateTime: DateTime) => {
  intro.value = getIntro(dateTime);
  return t(`questions.${dateTime.month}.${dateTime.day}`);
};

const initialDate = parseDate(new URLSearchParams(window.location.search).get('date')) ?? getToday();
let selectedDate = ref<DateTime>(initialDate);
let intro = ref(getIntro(initialDate));
let dailyQuestion = ref(loadQuestion(initialDate));
let customDate = ref<string>(initialDate.toFormat('yyyy-MM-dd'));
const shareError = ref(false);
const previousDay = computed(() => selectedDate.value.minus({ days: 1 }));
const nextDay = computed(() => selectedDate.value.plus({ days: 1 }));

const handleChange = () => {
  const dateTime = parseDate(customDate.value);
  if (!dateTime) {
    return;
  }

  refreshContent(dateTime);
};

const getDaysInYear = (dateTime: DateTime) => {
  return dateTime.isInLeapYear ? 366 : 365;
};

let totalDays = ref(getDaysInYear(initialDate));

const updateUrl = (dateTime: DateTime) => {
  const url = new URL(window.location.href);
  url.searchParams.set('date', dateTime.toFormat('yyyy-MM-dd'));
  window.history.replaceState(window.history.state, '', url);
};

const removeInvalidDateFromUrl = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete('date');
  window.history.replaceState(window.history.state, '', url);
};

const refreshContent = (dateTime: DateTime, syncUrl = true) => {
  const date = dateTime.startOf('day');
  dailyQuestion.value = loadQuestion(date);
  totalDays.value = getDaysInYear(date);
  selectedDate.value = date;
  customDate.value = date.toFormat('yyyy-MM-dd');
  if (syncUrl) {
    updateUrl(date);
  }
};

watch(locale, () => {
  dailyQuestion.value = loadQuestion(selectedDate.value);
});

let lastKnownToday = ref(getToday());
let touchStart: { x: number; y: number } | null = null;

const isInteractiveTarget = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('input, textarea, select, button, a, [contenteditable]:not([contenteditable="false"])') !== null;

const onKeydown = (event: KeyboardEvent) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isInteractiveTarget(event.target)) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    refreshContent(previousDay.value);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    refreshContent(nextDay.value);
  }
};

const onTouchStart = (event: TouchEvent) => {
  if (event.touches.length !== 1 || isInteractiveTarget(event.target)) {
    touchStart = null;
    return;
  }

  touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
};

const onTouchEnd = (event: TouchEvent) => {
  if (!touchStart || event.changedTouches.length !== 1) {
    touchStart = null;
    return;
  }

  const deltaX = event.changedTouches[0].clientX - touchStart.x;
  const deltaY = event.changedTouches[0].clientY - touchStart.y;
  touchStart = null;

  if (Math.abs(deltaX) < 50 || Math.abs(deltaX) < Math.abs(deltaY) * 1.3) {
    return;
  }

  refreshContent(deltaX < 0 ? nextDay.value : previousDay.value);
};

const onVisible = () => {
  if (document.visibilityState === 'visible') {
    const today = getToday();
    if (!lastKnownToday.value.hasSame(today, 'day') && selectedDate.value.hasSame(lastKnownToday.value, 'day')) {
      refreshContent(today);
    }

    lastKnownToday.value = today;
  }
};

const onPopstate = () => {
  const queryDate = new URLSearchParams(window.location.search).get('date');
  const date = parseDate(queryDate);
  if (queryDate && !date) {
    removeInvalidDateFromUrl();
  }
  refreshContent(date ?? getToday(), false);
};

const copyQuestion = async (text: string, url: string) => {
  if (!navigator.clipboard?.writeText) {
    throw new Error('Clipboard API is unavailable');
  }

  await navigator.clipboard.writeText(`${text}\n${url}`);
};

const shareCurrentQuestion = async () => {
  shareError.value = false;
  updateUrl(selectedDate.value);

  const dateFormat = locale.value === 'en' ? 'yyyy-MM-dd' : 'dd-MM-yyyy';
  const shareData = {
    title: document.title,
    text: `${selectedDate.value.toFormat(dateFormat)}: ${dailyQuestion.value}`,
    url: window.location.href,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }

      try {
        await copyQuestion(shareData.text, shareData.url);
      } catch {
        shareError.value = true;
      }
    }
  } else {
    try {
      await copyQuestion(shareData.text, shareData.url);
    } catch {
      shareError.value = true;
    }
  }
};

onMounted(() => {
  const initialQueryDate = new URLSearchParams(window.location.search).get('date');
  if (initialQueryDate && !parseDate(initialQueryDate)) {
    removeInvalidDateFromUrl();
  }
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('popstate', onPopstate);
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisible);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('popstate', onPopstate);
});
</script>

<template>
  <div class="daily-question"
       @touchstart.passive="onTouchStart"
       @touchend.passive="onTouchEnd"
       @touchcancel="touchStart = null">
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
                  :aria-label="$t('share')"
                  :title="$t('share')"
                  @click="shareCurrentQuestion">{{ $t('share') }}
          </button>
          <button :class="['btn', theme]" type="button"
                  :aria-label="$t('nextDay')"
                  :title="$t('nextDay')"
                  @click="refreshContent(nextDay)">&gt;
          </button>
        </div>
      </form>
    </div>
    <p v-if="shareError" class="share-error" role="alert">
      {{ $t('shareError') }}
    </p>
  </div>
</template>

<style scoped>
.daily-question {
  touch-action: pan-y;
}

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

.share-error {
  color: #b00020;
}

@media (max-width: 480px) {
  .button-row {
    flex-wrap: wrap;
    gap: 0.5em;
  }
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
