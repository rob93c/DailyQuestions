import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import DailyQuestion from '../src/components/DailyQuestion.vue';
import english from '../src/locales/en.json';
import italian from '../src/locales/it.json';

const mountDailyQuestion = (locale = 'en', theme = 'dark', attachTo?: string | Element) => {
  const i18n = createI18n({
    legacy: false,
    locale,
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
      provide: { theme },
    },
    attachTo,
  });
};

const createTouchEvent = (type: 'touchstart' | 'touchend', x: number, y: number) => {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    touches: { value: type === 'touchstart' ? [{ clientX: x, clientY: y }] : [] },
    changedTouches: { value: [{ clientX: x, clientY: y }] },
  });
  return event;
};

describe('DailyQuestion', () => {
  enableAutoUnmount(afterEach);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-02-28T12:00:00Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    delete (navigator as Partial<Navigator>).share;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    window.history.replaceState(null, '', '/');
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

  it('shows a past or future question for a directly selected date', async () => {
    const wrapper = mountDailyQuestion();
    const dateInput = wrapper.find<HTMLInputElement>('input[type="date"]');

    await dateInput.setValue('2024-02-27');
    await wrapper.get('form').trigger('change');

    expect(wrapper.get('h2').text()).toBe(english.questions['2']['27']);
    expect(wrapper.get('.question p').text()).toContain('was');
    expect(wrapper.get('h1').text()).toBe('366 questions');

    await dateInput.setValue('2024-03-01');
    await wrapper.get('form').trigger('change');

    expect(wrapper.get('h2').text()).toBe(english.questions['3']['1']);
    expect(wrapper.text()).toContain('peeking');
  });

  it('returns from another date with the Today button', async () => {
    const wrapper = mountDailyQuestion();

    await wrapper.get('button[aria-label="Go to the previous day"]').trigger('click');
    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-27');

    await wrapper.findAll('.button-row button')[1].trigger('click');

    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-28');
    expect(wrapper.get('h2').text()).toBe(english.questions['2']['28']);
  });

  it('reloads the selected question in the active locale', async () => {
    const wrapper = mountDailyQuestion();
    const i18n = wrapper.vm.$i18n;

    i18n.locale = 'it';
    await wrapper.vm.$nextTick();

    expect(wrapper.get('h2').text()).toBe(italian.questions['2']['28']);
  });

  it('uses 365 questions in a common year', async () => {
    vi.setSystemTime(new Date('2023-07-10T12:00:00Z'));
    const wrapper = mountDailyQuestion();

    expect(wrapper.get('h1').text()).toBe('365 questions');
  });

  it('applies the injected theme to navigation buttons', () => {
    const wrapper = mountDailyQuestion('en', 'light');

    expect(wrapper.get('button.btn').classes()).toContain('light');
  });

  it('shares the selected question with its date and link, and updates the URL', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    const wrapper = mountDailyQuestion();

    await wrapper.get('button[aria-label="Share"]').trigger('click');

    expect(window.location.search).toBe('?date=2024-02-28');
    expect(share).toHaveBeenCalledWith({
      title: document.title,
      text: `2024-02-28: ${english.questions['2']['28']}`,
      url: window.location.href,
    });
  });

  it('shares the Italian question with a localized date format', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: share,
    });
    const wrapper = mountDailyQuestion('it');

    await wrapper.get('button[aria-label="Condividi"]').trigger('click');

    expect(share).toHaveBeenCalledWith({
      title: document.title,
      text: `28-02-2024: ${italian.questions['2']['28']}`,
      url: window.location.href,
    });
  });

  it('falls back to copying when Web Share fails', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('Share failed', 'DataError'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountDailyQuestion();

    await wrapper.get('button[aria-label="Share"]').trigger('click');
    await flushPromises();

    expect(share).toHaveBeenCalledOnce();
    expect(writeText).toHaveBeenCalledWith(
      `2024-02-28: ${english.questions['2']['28']}\n${window.location.href}`,
    );
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('shows a localized error when sharing and clipboard fallback fail', async () => {
    const share = vi.fn().mockRejectedValue(new Error('Share failed'));
    const writeText = vi.fn().mockRejectedValue(new Error('Clipboard failed'));
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountDailyQuestion('it');

    await wrapper.get('button[aria-label="Condividi"]').trigger('click');
    await flushPromises();

    expect(writeText).toHaveBeenCalledOnce();
    expect(wrapper.get('[role="alert"]').text()).toBe(italian.shareError);
  });

  it('keeps Web Share cancellation silent without copying', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError'));
    const writeText = vi.fn();
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountDailyQuestion();

    await wrapper.get('button[aria-label="Share"]').trigger('click');
    await flushPromises();

    expect(writeText).not.toHaveBeenCalled();
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('shows the localized share label', async () => {
    const wrapper = mountDailyQuestion('it');

    expect(wrapper.get('button[aria-label="Condividi"]').text()).toBe('Condividi');
  });

  it('copies the selected question and link when Web Share is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountDailyQuestion();

    await wrapper.get('button[aria-label="Share"]').trigger('click');

    expect(window.location.search).toBe('?date=2024-02-28');
    expect(writeText).toHaveBeenCalledWith(
      `2024-02-28: ${english.questions['2']['28']}\n${window.location.href}`,
    );
  });

  it('copies the Italian question and link when Web Share is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mountDailyQuestion('it');

    await wrapper.get('button[aria-label="Condividi"]').trigger('click');

    expect(writeText).toHaveBeenCalledWith(
      `28-02-2024: ${italian.questions['2']['28']}\n${window.location.href}`,
    );
  });

  it('initializes from the URL date and replaces it on date changes', async () => {
    window.history.replaceState(null, '', '/?date=2024-02-29&source=share#question');
    const wrapper = mountDailyQuestion();

    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-29');
    expect(wrapper.get('h2').text()).toBe(english.questions['2']['29']);

    await wrapper.get('button[aria-label="Go to the next day"]').trigger('click');

    expect(window.location.search).toBe('?date=2024-03-01&source=share');
    expect(window.location.hash).toBe('#question');
  });

  it('falls back to today and removes an invalid date query parameter', async () => {
    window.history.replaceState(null, '', '/?date=2024-02-30&source=share');
    const wrapper = mountDailyQuestion();

    await wrapper.vm.$nextTick();

    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-28');
    expect(window.location.search).toBe('?source=share');
  });

  it('supports arrow-key navigation without intercepting date input keys', async () => {
    const wrapper = mountDailyQuestion('en', 'dark', document.body);
    const dateInput = wrapper.find<HTMLInputElement>('input[type="date"]');
    const inputKey = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });

    dateInput.element.dispatchEvent(inputKey);
    expect(dateInput.element.value).toBe('2024-02-28');
    expect(inputKey.defaultPrevented).toBe(false);

    const navigationKey = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    document.dispatchEvent(navigationKey);
    await wrapper.vm.$nextTick();

    expect(dateInput.element.value).toBe('2024-02-29');
    expect(navigationKey.defaultPrevented).toBe(true);
    expect(window.location.search).toBe('?date=2024-02-29');
    wrapper.unmount();
  });

  it('navigates on deliberate horizontal swipes but ignores vertical gestures', async () => {
    const wrapper = mountDailyQuestion();
    const question = wrapper.get('.question').element;

    question.dispatchEvent(createTouchEvent('touchstart', 160, 80));
    question.dispatchEvent(createTouchEvent('touchend', 90, 90));
    await wrapper.vm.$nextTick();
    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-29');

    question.dispatchEvent(createTouchEvent('touchstart', 100, 80));
    question.dispatchEvent(createTouchEvent('touchend', 90, 160));
    await wrapper.vm.$nextTick();
    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-02-29');
  });

  it('updates the displayed date when browser history changes the URL', async () => {
    const wrapper = mountDailyQuestion();

    window.history.replaceState(null, '', '/?date=2024-03-01');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await wrapper.vm.$nextTick();

    expect(wrapper.find<HTMLInputElement>('input[type="date"]').element.value).toBe('2024-03-01');
    expect(wrapper.get('h2').text()).toBe(english.questions['3']['1']);
  });
});
