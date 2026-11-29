import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import App from '../src/App.vue';
import english from '../src/locales/en.json';
import italian from '../src/locales/it.json';

describe('App locale selection', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('updates translated content and persists the selected locale', async () => {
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
    const wrapper = mount(App, { global: { plugins: [i18n] } });

    await wrapper.get('#locale-selector').setValue('it');
    await wrapper.vm.$nextTick();

    expect(wrapper.get('label[for="date"]').text()).toContain(italian.specificDate.trim());
    expect(wrapper.find<HTMLSelectElement>('#locale-selector').element.value).toBe('it');
    expect(localStorage.getItem('preferred-locale')).toBe('it');
  });

  it('renders all supported locale options and the GitHub link', () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'en',
      fallbackLocale: 'en',
      messages: { en: english, it: italian },
    });
    const wrapper = mount(App, { global: { plugins: [i18n] } });

    expect(wrapper.findAll('#locale-selector option').map((option) => option.text())).toEqual([
      'English',
      'Italiano',
    ]);
    expect(wrapper.get('a[href="https://github.com/rob93c/DailyQuestions"]').attributes('target')).toBe('_blank');
  });

  it('uses the system dark theme and updates it when the preference changes', async () => {
    let changeListener: ((event: MediaQueryListEvent) => void) | undefined;
    const removeEventListener = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: true,
        addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
          changeListener = listener;
        }),
        removeEventListener,
      })),
    });
    const i18n = createI18n({
      legacy: false,
      locale: 'en',
      fallbackLocale: 'en',
      messages: { en: english, it: italian },
    });
    const wrapper = mount(App, { global: { plugins: [i18n] } });
    await wrapper.vm.$nextTick();

    expect(wrapper.get('img.github').attributes('src')).toBe('/assets/dark-github.svg');

    changeListener?.({ matches: false } as MediaQueryListEvent);
    await wrapper.vm.$nextTick();

    expect(wrapper.get('img.github').attributes('src')).toBe('/assets/light-github.svg');

    wrapper.unmount();
    expect(removeEventListener).toHaveBeenCalledWith('change', changeListener);
  });
});
