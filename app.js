/**
 * Отправка заявки в Telegram.
 *
 * Это единственная точка интеграции. В демо-версии функция имитирует
 * успешный ответ, чтобы можно было проверить весь сценарий формы.
 *
 * Для боевой версии:
 * 1. Токен бота хранится только на сервере или в Cloudflare Worker:
 *    TELEGRAM_BOT_TOKEN=... в .env, переменная окружения, а не в этом файле.
 * 2. Браузер отправляет payload на ваш endpoint, например:
 *    const response = await fetch('/api/lead', {
 *      method: 'POST',
 *      headers: { 'Content-Type': 'application/json' },
 *      body: JSON.stringify(payload)
 *    });
 *    if (!response.ok) throw new Error('Lead endpoint error');
 * 3. Сервер подставляет TELEGRAM_BOT_TOKEN в запрос:
 *    https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/sendMessage
 *
 * Токен нельзя держать в app.js: файл публичный и попадёт в Git.
 *
 * @param {Object} payload
 * @param {string} payload.phone
 * @param {string} payload.service
 * @param {string} payload.carType
 * @param {string} payload.car
 * @param {string} payload.source
 * @returns {Promise<{ok: boolean, demo: boolean}>}
 */
async function sendToTelegram(payload) {
  if (!payload || !payload.phone) {
    throw new Error('Недостаточно данных для заявки');
  }

  // Демо-сценарий: даём интерфейсу показать состояние отправки и подтверждение.
  await new Promise((resolve) => window.setTimeout(resolve, 650));
  return { ok: true, demo: true };
}

window.sendToTelegram = sendToTelegram;

(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phonePattern = /^375(25|29|33|44)\d{7}$/;

  root.classList.add('js');

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* ---------- Мобильная маска и валидация ---------- */

  function getPhoneDigits(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.startsWith('375')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('80')) {
      digits = digits.slice(2);
    }
    return digits.slice(0, 9);
  }

  function formatPhone(value) {
    const digits = getPhoneDigits(value);
    if (!digits) {
      return '';
    }

    let result = '+375 (' + digits.slice(0, 2);
    if (digits.length >= 2) {
      result += ')';
    }
    if (digits.length > 2) {
      result += ' ' + digits.slice(2, 5);
    }
    if (digits.length > 5) {
      result += '-' + digits.slice(5, 7);
    }
    if (digits.length > 7) {
      result += '-' + digits.slice(7, 9);
    }
    return result;
  }

  function isValidPhone(value) {
    const digits = getPhoneDigits(value);
    return digits.length === 9 && phonePattern.test('375' + digits);
  }

  function setFieldError(field, message) {
    if (!field) {
      return;
    }
    const wrapper = field.closest('.form-field');
    if (wrapper) {
      wrapper.classList.add('has-error');
    }
    field.setAttribute('aria-invalid', 'true');
    const errorId = field.getAttribute('aria-describedby');
    const errorNode = errorId ? document.getElementById(errorId) : null;
    if (errorNode) {
      errorNode.textContent = message;
    }
  }

  function clearFieldError(field) {
    if (!field) {
      return;
    }
    const wrapper = field.closest('.form-field');
    if (wrapper) {
      wrapper.classList.remove('has-error');
    }
    field.removeAttribute('aria-invalid');
    const errorId = field.getAttribute('aria-describedby');
    const errorNode = errorId ? document.getElementById(errorId) : null;
    if (errorNode) {
      errorNode.textContent = '';
    }
  }

  function validatePhoneField(field) {
    if (!field) {
      return null;
    }
    const digits = getPhoneDigits(field.value);
    let message = '';

    if (!digits) {
      message = 'Введите номер телефона.';
    } else if (digits.length < 9) {
      message = 'Введите номер полностью: +375 (__) ___-__-__.';
    } else if (!phonePattern.test('375' + digits)) {
      message = 'Проверьте код оператора: 25, 29, 33 или 44.';
    }

    if (message) {
      setFieldError(field, message);
      return null;
    }

    const formatted = formatPhone(field.value);
    field.value = formatted;
    clearFieldError(field);
    return formatted;
  }

  function attachPhoneMask(input) {
    if (!input) {
      return;
    }

    input.addEventListener('focus', () => {
      if (!getPhoneDigits(input.value)) {
        input.value = '+375 (';
      }
    });

    input.addEventListener('input', () => {
      const formatted = formatPhone(input.value);
      if (formatted !== input.value) {
        input.value = formatted;
      }
      if (input.getAttribute('aria-invalid') === 'true' && isValidPhone(input.value)) {
        clearFieldError(input);
      }
    });

    input.addEventListener('blur', () => {
      if (!getPhoneDigits(input.value)) {
        input.value = '';
      }
    });
  }

  /* ---------- Шапка ---------- */

  const header = document.getElementById('siteHeader');
  if (header) {
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  const year = document.getElementById('year');
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  /* ---------- Появление блоков ---------- */

  const revealItems = $$('[data-reveal]');
  $$('.trust-grid, .services-grid, .reviews-grid').forEach((grid) => {
    Array.from(grid.children).forEach((child, index) => {
      child.style.setProperty('--reveal-delay', String(index * 55) + 'ms');
    });
  });

  if ('IntersectionObserver' in window && !prefersReducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

    revealItems.forEach((item) => revealObserver.observe(item));

    // Страховка: контент не должен остаться невидимым, если браузер
    // пропустил IntersectionObserver при быстрой прокрутке или смене таба.
    window.setTimeout(() => {
      revealItems.forEach((item) => item.classList.add('is-visible'));
    }, 2600);
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* ---------- Табы услуг ---------- */

  const tabs = $$('.service-tab');
  const panels = $$('.service-panel');

  function activateTab(tab, shouldFocus = false) {
    if (!tab) {
      return;
    }

    tabs.forEach((item) => {
      const isActive = item === tab;
      item.classList.toggle('is-active', isActive);
      item.setAttribute('aria-selected', String(isActive));
      item.tabIndex = isActive ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isActive = panel.id === tab.getAttribute('aria-controls');
      panel.hidden = !isActive;
      panel.classList.toggle('is-active', isActive);
      if (isActive) {
        $$('[data-reveal]', panel).forEach((item) => item.classList.add('is-visible'));
      }
    });

    if (shouldFocus) {
      tab.focus();
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));

    tab.addEventListener('keydown', (event) => {
      let nextIndex = null;

      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  });

  /* ---------- Подстановка услуги в форму ---------- */

  const calculatorSection = document.getElementById('calculator');
  const calcCard = document.getElementById('calcCard');
  const calcForm = document.getElementById('calcForm');
  const calcSuccess = document.getElementById('calcSuccess');
  const serviceSelect = document.getElementById('serviceSelect');
  const serviceError = document.getElementById('serviceError');
  const calcPhone = document.getElementById('calcPhone');
  const calcStatus = document.getElementById('calcStatus');
  const calcSubmit = document.getElementById('calcSubmit');
  const serviceButtons = $$('[data-service]');

  function scrollToCalculator() {
    if (!calculatorSection) {
      return;
    }
    calculatorSection.scrollIntoView({
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  function highlightCalculator() {
    if (!calcCard) {
      return;
    }
    calcCard.classList.remove('is-highlighted');
    void calcCard.offsetWidth;
    calcCard.classList.add('is-highlighted');
    window.setTimeout(() => calcCard.classList.remove('is-highlighted'), 1400);
  }

  serviceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const service = button.getAttribute('data-service');
      if (!service || !serviceSelect) {
        return;
      }

      const optionExists = Array.from(serviceSelect.options).some((option) => option.value === service);
      if (!optionExists) {
        const newOption = document.createElement('option');
        newOption.value = service;
        newOption.textContent = service;
        serviceSelect.appendChild(newOption);
      }

      serviceSelect.value = service;
      if (serviceError) {
        serviceError.textContent = '';
      }
      if (serviceSelect.closest('.form-field')) {
        serviceSelect.closest('.form-field').classList.remove('has-error');
      }
      serviceSelect.removeAttribute('aria-invalid');

      if (calcStatus) {
        calcStatus.textContent = 'Услуга «' + service + '» уже выбрана в форме расчёта.';
      }

      scrollToCalculator();
      highlightCalculator();
    });
  });

  /* ---------- Форма расчёта ---------- */

  attachPhoneMask(calcPhone);

  if (calcPhone) {
    calcPhone.addEventListener('input', () => {
      if (calcStatus && calcStatus.textContent) {
        calcStatus.textContent = '';
      }
    });
  }

  if (serviceSelect) {
    serviceSelect.addEventListener('change', () => {
      if (serviceError) {
        serviceError.textContent = '';
      }
      if (serviceSelect.closest('.form-field')) {
        serviceSelect.closest('.form-field').classList.remove('has-error');
      }
      serviceSelect.removeAttribute('aria-invalid');
    });
  }

  function setLoading(button, isLoading) {
    if (!button) {
      return;
    }
    button.classList.toggle('is-loading', isLoading);
    button.disabled = isLoading;
    button.setAttribute('aria-busy', String(isLoading));
  }

  function fillSuccess(payload) {
    const typeNode = document.getElementById('successType');
    const serviceNode = document.getElementById('successService');
    const carNode = document.getElementById('successCar');
    const phoneNode = document.getElementById('successPhone');

    if (typeNode) {
      typeNode.textContent = payload.carType;
    }
    if (serviceNode) {
      serviceNode.textContent = payload.service;
    }
    if (carNode) {
      carNode.textContent = payload.car || 'Не указан';
    }
    if (phoneNode) {
      phoneNode.textContent = payload.phone;
    }
  }

  function resetCalculator() {
    if (!calcForm || !calcSuccess) {
      return;
    }
    calcForm.reset();
    calcForm.hidden = false;
    calcSuccess.hidden = true;
    if (calcStatus) {
      calcStatus.textContent = '';
    }
    if (calcPhone) {
      clearFieldError(calcPhone);
    }
    if (serviceSelect) {
      clearFieldError(serviceSelect);
    }
    setLoading(calcSubmit, false);
    if (calcCard) {
      calcCard.classList.remove('is-highlighted');
      calcCard.scrollIntoView({
        behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
        block: 'center'
      });
    }
    if (calcPhone) {
      calcPhone.focus({ preventScroll: true });
    }
  }

  const calcReset = document.getElementById('calcReset');
  if (calcReset) {
    calcReset.addEventListener('click', resetCalculator);
  }

  if (calcForm && calcSuccess && calcPhone && serviceSelect) {
    calcForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (calcForm.dataset.busy === 'true') {
        return;
      }

      if (calcStatus) {
        calcStatus.textContent = '';
      }

      if (!serviceSelect.value) {
        setFieldError(serviceSelect, 'Выберите услугу из списка.');
        serviceSelect.focus();
        return;
      }

      const phone = validatePhoneField(calcPhone);
      if (!phone) {
        calcPhone.focus();
        return;
      }

      const carTypeField = $('input[name="carType"]:checked', calcForm);
      const carType = carTypeField ? carTypeField.value : 'Не указан';
      const carModel = $('#carModel', calcForm);
      const service = serviceSelect.value;
      const payload = {
        source: 'calculator',
        carType,
        service,
        car: carModel ? carModel.value.trim() : '',
        phone,
        page: window.location.href,
        submittedAt: new Date().toISOString()
      };

      calcForm.dataset.busy = 'true';
      setLoading(calcSubmit, true);

      try {
        await sendToTelegram(payload);
        fillSuccess(payload);
        calcForm.hidden = true;
        calcSuccess.hidden = false;
        calcSuccess.focus({ preventScroll: true });
        calcSuccess.scrollIntoView({
          behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
          block: 'center'
        });
      } catch (error) {
        if (calcStatus) {
          calcStatus.textContent = 'Не удалось сформировать заявку. Позвоните: +375 (29) 651-81-00.';
        }
      } finally {
        calcForm.dataset.busy = 'false';
        setLoading(calcSubmit, false);
      }
    });
  }

  /* ---------- Модалка записи ---------- */

  const modal = document.getElementById('bookingModal');
  const bookingForm = document.getElementById('bookingForm');
  const bookingPhone = document.getElementById('bookingPhone');
  const bookingService = document.getElementById('bookingService');
  const bookingComment = document.getElementById('bookingComment');
  const bookingSuccess = document.getElementById('bookingSuccess');
  const bookingSuccessPhone = document.getElementById('bookingSuccessPhone');
  const bookingStatus = document.getElementById('bookingStatus');
  const bookingSubmit = document.getElementById('bookingSubmit');
  const bookingDone = document.getElementById('bookingDone');
  const openModalButtons = $$('[data-open-modal]');
  let lastFocusedElement = null;
  let modalCloseTimer = null;

  attachPhoneMask(bookingPhone);

  function resetBookingForm() {
    if (!bookingForm) {
      return;
    }
    bookingForm.reset();
    bookingForm.hidden = false;
    if (bookingSuccess) {
      bookingSuccess.hidden = true;
    }
    if (bookingStatus) {
      bookingStatus.textContent = '';
    }
    if (bookingPhone) {
      clearFieldError(bookingPhone);
    }
    setLoading(bookingSubmit, false);
  }

  function getFocusable(container) {
    return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter((element) => element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true');
  }

  function openModal(trigger) {
    if (!modal) {
      return;
    }

    if (modalCloseTimer) {
      window.clearTimeout(modalCloseTimer);
      modalCloseTimer = null;
    }

    lastFocusedElement = trigger || document.activeElement;
    if (bookingSuccess && !bookingSuccess.hidden) {
      resetBookingForm();
    }

    modal.hidden = false;
    document.body.classList.add('modal-open');
    window.requestAnimationFrame(() => modal.classList.add('is-open'));

    window.setTimeout(() => {
      if (!modal.hidden && bookingPhone) {
        bookingPhone.focus({ preventScroll: true });
      }
    }, 240);
  }

  function closeModal() {
    if (!modal || modal.hidden) {
      return;
    }

    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus({ preventScroll: true });
    }

    modalCloseTimer = window.setTimeout(() => {
      modal.hidden = true;
      modalCloseTimer = null;
    }, 240);
  }

  openModalButtons.forEach((button) => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => openModal(button));
  });

  if (modal) {
    $$('[data-close-modal]', modal).forEach((element) => {
      element.addEventListener('click', closeModal);
    });

    modal.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || modal.hidden) {
        return;
      }

      const focusable = getFocusable(modal);
      if (!focusable.length) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.hidden) {
      closeModal();
    }
  });

  if (bookingForm && bookingPhone && bookingSuccess) {
    bookingForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (bookingForm.dataset.busy === 'true') {
        return;
      }

      if (bookingStatus) {
        bookingStatus.textContent = '';
      }

      const phone = validatePhoneField(bookingPhone);
      if (!phone) {
        bookingPhone.focus();
        return;
      }

      const payload = {
        source: 'booking_modal',
        service: bookingService ? bookingService.value || 'Уточнит по телефону' : 'Уточнит по телефону',
        car: '',
        comment: bookingComment ? bookingComment.value.trim() : '',
        phone,
        page: window.location.href,
        submittedAt: new Date().toISOString()
      };

      bookingForm.dataset.busy = 'true';
      setLoading(bookingSubmit, true);

      try {
        await sendToTelegram(payload);
        if (bookingSuccessPhone) {
          bookingSuccessPhone.textContent = phone;
        }
        bookingForm.hidden = true;
        bookingSuccess.hidden = false;
        bookingSuccess.focus({ preventScroll: true });
      } catch (error) {
        if (bookingStatus) {
          bookingStatus.textContent = 'Не удалось отправить заявку. Позвоните: +375 (29) 651-81-00.';
        }
      } finally {
        bookingForm.dataset.busy = 'false';
        setLoading(bookingSubmit, false);
      }
    });
  }

  if (bookingDone) {
    bookingDone.addEventListener('click', () => {
      closeModal();
      window.setTimeout(resetBookingForm, 250);
    });
  }

  if (bookingPhone) {
    bookingPhone.addEventListener('input', () => {
      if (bookingStatus && bookingStatus.textContent) {
        bookingStatus.textContent = '';
      }
    });
  }

  /* ---------- Плавный скролл для старых браузеров ---------- */

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) {
      return;
    }
    const targetId = link.getAttribute('href');
    if (!targetId || targetId === '#') {
      return;
    }
    const target = document.querySelector(targetId);
    if (!target) {
      return;
    }
    event.preventDefault();
    target.scrollIntoView({
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
      block: 'start'
    });
    if (history.pushState) {
      history.pushState(null, '', targetId);
    }
  });
})();
