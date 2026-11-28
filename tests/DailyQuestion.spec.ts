import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import DailyQuestion from '../src/components/DailyQuestion.vue';
import english from '../src/locales/en.json';
import italian from '../src/locales/it.json';

const mountDailyQuestion = () => {
  const i18n = createI18n({
    legacy: false,
    locale: 'en',
    fallbackLocale: 'en',
    messages: { en: english, it: italian },
    datetimeFormats: {
      en: { long: { month: 'long', day: 'numeric', weekday: 'long' } },
      it: { long: { month: 'long', day: 'numeric', weekday: 'long' } },
    },
  });

  return mount(DailyQuestion, {
    global: {
      plugins: [i18n],
      provide: { theme: 'dark' },
    },
  });
};

describe('DailyQuestion', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-02-28T12:00:00Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('navigates between dates and updates the year length', async () => {
    const wrapper = mountDailyQuestion();

    expect(wrapper.get('h1').text()).toBe('366 questions');
    await wrapper.get('button[aria-label="Go to the next day"]').trigger('click');
    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-29');
    expect(wrapper.get('h2').text()).toBe(english.questions['2']['29']);

    await wrapper.get('button[aria-label="Go to the previous day"]').trigger('click');
    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-28');
    expect(wrapper.get('h2').text()).toBe(english.questions['2']['28']);
  });

  it('keeps the previous selection when the date input is invalid', async () => {
    const wrapper = mountDailyQuestion();
    const question = wrapper.get('h2').text();
    const dateInput = wrapper.find<HTMLInputElement>('input[type="date"]');

    await dateInput.setValue('');
    await wrapper.get('form').trigger('change');

    expect(dateInput.element.value).toBe('');
    expect(wrapper.get('h2').text()).toBe(question);
    expect(wrapper.get('h1').text()).toBe('366 questions');
  });

  it('refreshes today when the tab becomes visible on a new day', async () => {
    const wrapper = mountDailyQuestion();
    const visibilityState = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');

    vi.setSystemTime(new Date('2024-02-29T12:00:00Z'));
    document.dispatchEvent(new Event('visibilitychange'));
    await wrapper.vm.$nextTick();

    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-29');
    expect(wrapper.get('h2').text()).toBe(english.questions['2']['29']);
    visibilityState.mockRestore();
  });
});
