/**
 * Чудной гусь — учебное бронирование мест
 * Ночь саги «Сумерки»
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'chudnoy-goose-bookings-v1';
  const ROWS = [
    { id: 'A', name: 'Ряд A', price: 590, label: 'Premium' },
    { id: 'B', name: 'Ряд B', price: 540, label: 'Comfort' },
    { id: 'C', name: 'Ряд C', price: 490, label: 'Standard' },
    { id: 'D', name: 'Ряд D', price: 490, label: 'Standard' },
    { id: 'E', name: 'Ряд E', price: 450, label: 'Economy' },
    { id: 'F', name: 'Ряд F', price: 450, label: 'Economy' },
  ];
  const SEATS_PER_SIDE = 4; // 4 | aisle | 4
  const TOTAL_SEATS = ROWS.length * SEATS_PER_SIDE * 2;

  const SESSIONS = [
    {
      id: 'twilight',
      title: 'Сумерки',
      year: 2008,
      time: '17:30',
      runtime: '122 мин',
      tag: 'Глава I',
      poster: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80',
      backdrop: 'https://images.unsplash.com/photo-1544039161-b0c20826c6f6?auto=format&fit=crop&w=1400&q=88',
      description: 'Бэлла и Эдвард. Начало легенды.',
    },
    {
      id: 'newmoon',
      title: 'Новолуние',
      year: 2009,
      time: '20:00',
      runtime: '130 мин',
      tag: 'Глава II',
      poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80',
      backdrop: 'https://images.unsplash.com/photo-1509248961158-e54f69324553?auto=format&fit=crop&w=1400&q=88',
      description: 'Тьма, волки и разбитое сердце.',
    },
    {
      id: 'eclipse',
      title: 'Затмение',
      year: 2010,
      time: '22:30',
      runtime: '124 мин',
      tag: 'Глава III',
      poster: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=900&q=80',
      backdrop: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1400&q=88',
      description: 'Выбор, битва и клятва.',
    },
    {
      id: 'breakingdawn',
      title: 'Рассвет',
      year: 2011,
      time: '00:45',
      runtime: '117 мин',
      tag: 'Глава IV',
      poster: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=900&q=80',
      backdrop: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&w=1400&q=88',
      description: 'Финал саги. Навсегда.',
    },
  ];

  // Deterministic "occupied" seats per session (demo variety)
  const OCCUPIED_MAP = {
    twilight: ['A2', 'A3', 'B5', 'C1', 'C8', 'D4', 'E6', 'F2', 'F7'],
    newmoon: ['A1', 'A8', 'B3', 'B4', 'C6', 'D2', 'D7', 'E3', 'E8', 'F5'],
    eclipse: ['A4', 'A5', 'B1', 'B8', 'C3', 'C4', 'D6', 'E1', 'E5', 'F3', 'F4'],
    breakingdawn: ['A6', 'B2', 'B6', 'B7', 'C2', 'C7', 'D1', 'D5', 'D8', 'E4', 'F1', 'F8'],
  };

  // ——— State ———
  let activeSessionId = SESSIONS[0].id;
  let selectedSeats = new Set(); // seat keys like "A3"
  let filterPrice = '';
  let filterFreeOnly = false;
  let bookings = loadBookings();

  // ——— DOM ———
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const els = {
    sessionTabs: $('#session-tabs'),
    hallGrid: $('#hall-grid'),
    seatList: $('#seat-list'),
    screenTitle: $('#screen-title'),
    screenBackdrop: $('#screen-backdrop'),
    selectionMeta: $('#selection-meta'),
    selectionContent: $('#selection-content'),
    confirmBtn: $('#confirm-btn'),
    confirmError: $('#confirm-error'),
    confirmSuccess: $('#confirm-success'),
    bookingsList: $('#bookings-list'),
    filterPrice: $('#filter-price'),
    filterFree: $('#filter-free'),
    filterReset: $('#filter-reset'),
    visibleCount: $('#visible-count'),
    filterMessage: $('#filter-message'),
    hallEmpty: $('#hall-empty'),
    listEmpty: $('#list-empty'),
    mobileBar: $('#mobile-bar'),
    mobileCount: $('#mobile-count'),
    mobileTotal: $('#mobile-total'),
    mobileConfirm: $('#mobile-confirm'),
    page: $('#page'),
    resetDemo: $('#reset-demo'),
    resetPanel: $('#reset-panel'),
  };

  // ——— Helpers ———
  function seatKey(rowId, num) {
    return `${rowId}${num}`;
  }

  function parseSeatKey(key) {
    const rowId = key[0];
    const num = parseInt(key.slice(1), 10);
    return { rowId, num };
  }

  function getRow(rowId) {
    return ROWS.find((r) => r.id === rowId);
  }

  function formatPrice(n) {
    return `${n.toLocaleString('ru-RU')} ₽`;
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveBookings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  }

  function getOccupiedForSession(sessionId) {
    const base = new Set(OCCUPIED_MAP[sessionId] || []);
    // Also mark seats from existing bookings for this session
    bookings
      .filter((b) => b.sessionId === sessionId)
      .forEach((b) => b.seats.forEach((s) => base.add(s)));
    return base;
  }

  function getActiveSession() {
    return SESSIONS.find((s) => s.id === activeSessionId) || SESSIONS[0];
  }

  function isSeatVisible(key, occupied) {
    const { rowId } = parseSeatKey(key);
    const row = getRow(rowId);
    if (!row) return false;
    if (filterPrice && row.price > Number(filterPrice)) return false;
    if (filterFreeOnly && occupied.has(key)) return false;
    return true;
  }

  function calcTotal() {
    let total = 0;
    selectedSeats.forEach((key) => {
      const { rowId } = parseSeatKey(key);
      const row = getRow(rowId);
      if (row) total += row.price;
    });
    return total;
  }

  // ——— Render sessions ———
  function renderSessions() {
    const occupied = getOccupiedForSession(activeSessionId);
    els.sessionTabs.innerHTML = SESSIONS.map((s, i) => {
      const freeCount = TOTAL_SEATS - getOccupiedForSession(s.id).size;
      const isActive = s.id === activeSessionId;
      return `
        <button type="button"
          class="session-card${isActive ? ' is-active' : ''}"
          data-session="${s.id}"
          aria-pressed="${isActive}"
          style="animation-delay: ${i * 0.06}s">
          <div class="poster-wrap">
            <img src="${s.poster}" alt="" loading="lazy" onerror="this.parentElement.classList.add('image-fallback')">
            <span class="poster-number">0${i + 1}</span>
            <span class="poster-tag">${s.tag}</span>
            <div class="poster-bottom">
              <div>
                <small>${s.year}</small>
                <strong>${s.title}</strong>
              </div>
              <span class="poster-time">${s.time}</span>
            </div>
            <span class="session-selected" aria-hidden="true"><svg><use href="#i-check"/></svg></span>
          </div>
          <div class="session-info">
            <span class="session-meta">${s.description}</span>
            <span class="session-runtime"><svg><use href="#i-clock"/></svg> ${s.runtime}</span>
          </div>
        </button>
      `;
    }).join('');

    // Update screen
    const session = getActiveSession();
    els.screenTitle.textContent = session.title;
    els.screenBackdrop.style.backgroundImage = `
      linear-gradient(180deg, rgba(10,12,16,.22), rgba(10,12,16,.9)),
      url('${session.backdrop}')`;
    els.selectionMeta.textContent = `${session.time} · ${session.title} · ${session.year}`;
  }

  // ——— Render hall ———
  function renderHall() {
    const occupied = getOccupiedForSession(activeSessionId);
    let visibleCount = 0;
    let totalInFilter = 0;

    els.hallGrid.innerHTML = ROWS.map((row, rowIndex) => {
      const left = [];
      const right = [];
      for (let n = 1; n <= SEATS_PER_SIDE; n++) {
        left.push(buildSeatButton(row, n, occupied, rowIndex));
        right.push(buildSeatButton(row, n + SEATS_PER_SIDE, occupied, rowIndex));
      }
      for (let n = 1; n <= SEATS_PER_SIDE * 2; n++) {
        const key = seatKey(row.id, n);
        totalInFilter++;
        if (isSeatVisible(key, occupied)) visibleCount++;
      }
      return `
        <div class="hall-row" data-row="${row.id}">
          <div class="row-label">
            <span class="row-name">${row.name}</span>
            <span class="row-price">${formatPrice(row.price)}</span>
          </div>
          <div class="seats">
            ${left.join('')}
            <span class="seat-aisle" aria-hidden="true"></span>
            ${right.join('')}
          </div>
        </div>
      `;
    }).join('');

    // Seat list (alternative)
    const listItems = [];
    ROWS.forEach((row) => {
      for (let n = 1; n <= SEATS_PER_SIDE * 2; n++) {
        const key = seatKey(row.id, n);
        const isOcc = occupied.has(key);
        const isSel = selectedSeats.has(key);
        const visible = isSeatVisible(key, occupied);
        if (!visible) continue;
        listItems.push(`
          <li>
            <button type="button"
              class="seat-item${isSel ? ' is-selected' : ''}${isOcc ? ' is-occupied' : ''}"
              data-seat="${key}"
              ${isOcc ? 'disabled' : ''}
              aria-pressed="${isSel}">
              <span class="seat-item-name">${key} · ${row.label}</span>
              <span class="seat-item-price">${formatPrice(row.price)}</span>
              <span class="seat-item-status">${isOcc ? 'Занято' : isSel ? 'Выбрано' : 'Свободно'}</span>
            </button>
          </li>
        `);
      }
    });
    els.seatList.innerHTML = listItems.join('');

    // Empty states & counters
    const anyVisible = visibleCount > 0;
    els.hallEmpty.hidden = anyVisible;
    els.listEmpty.hidden = listItems.length > 0;
    els.visibleCount.textContent = anyVisible
      ? `Показано ${visibleCount} из ${TOTAL_SEATS} мест`
      : 'Нет мест по фильтрам';
    els.filterMessage.hidden = anyVisible;
    if (!anyVisible) {
      els.filterMessage.hidden = false;
      els.filterMessage.textContent = 'Измени фильтры или сбрось их';
    }

    // Stagger seat animation
    $$('.seat', els.hallGrid).forEach((btn, i) => {
      btn.style.animationDelay = `${(i % 16) * 0.018}s`;
    });
  }

  function buildSeatButton(row, num, occupied, rowIndex) {
    const key = seatKey(row.id, num);
    const isOcc = occupied.has(key);
    const isSel = selectedSeats.has(key);
    const visible = isSeatVisible(key, occupied);
    const classes = [
      'seat',
      isSel ? 'is-selected' : '',
      isOcc ? 'is-occupied' : '',
      !visible ? 'is-hidden' : '',
    ].filter(Boolean).join(' ');

    return `
      <button type="button"
        class="${classes}"
        data-seat="${key}"
        ${isOcc || !visible ? 'disabled' : ''}
        aria-label="Место ${key}, ${formatPrice(row.price)}${isOcc ? ', занято' : isSel ? ', выбрано' : ''}"
        aria-pressed="${isSel}"
        title="${key} · ${formatPrice(row.price)}">
        ${num}
        ${isSel ? '<span class="seat-badge">✓</span>' : ''}
      </button>
    `;
  }

  // ——— Selection panel ———
  function renderSelection() {
    const total = calcTotal();
    const count = selectedSeats.size;

    if (count === 0) {
      els.selectionContent.innerHTML = `
        <div class="empty-selection">
          <span class="empty-seat"><svg><use href="#i-seat"/></svg></span>
          <p>Пока ни одного места.<br><small>Выбери кресла на схеме зала.</small></p>
        </div>`;
    } else {
      const items = [...selectedSeats]
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((key, i) => {
          const { rowId } = parseSeatKey(key);
          const row = getRow(rowId);
          return `
            <li>
              <span class="pick-main">
                <span class="pick-index">${i + 1}</span>
                <span class="pick-label">${key}</span>
              </span>
              <span class="pick-price">${formatPrice(row.price)}</span>
              <button type="button" class="pick-remove" data-remove="${key}" aria-label="Убрать ${key}">
                <svg><use href="#i-close"/></svg>
              </button>
            </li>`;
        })
        .join('');

      els.selectionContent.innerHTML = `
        <ul class="pick-list">${items}</ul>
        <div class="total">
          <span>Итого · ${count} ${pluralSeats(count)}</span>
          <strong>${formatPrice(total)}</strong>
        </div>`;
    }

    els.confirmBtn.disabled = count === 0;
    hideMessages();

    // Mobile bar
    if (count > 0) {
      els.mobileBar.hidden = false;
      els.page.classList.add('has-bar');
      els.mobileCount.textContent = `${count} ${pluralSeats(count)}`;
      els.mobileTotal.textContent = formatPrice(total);
    } else {
      els.mobileBar.hidden = true;
      els.page.classList.remove('has-bar');
    }
  }

  function pluralSeats(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'место';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'места';
    return 'мест';
  }

  // ——— Bookings ———
  function renderBookings() {
    if (!bookings.length) {
      els.bookingsList.innerHTML = `<p class="empty-bookings">Здесь появятся твои забронированные места.</p>`;
      return;
    }

    els.bookingsList.innerHTML = bookings
      .slice()
      .reverse()
      .map((b) => {
        const session = SESSIONS.find((s) => s.id === b.sessionId) || { title: b.title, time: b.time };
        const seatsStr = b.seats.sort((a, c) => a.localeCompare(c, undefined, { numeric: true })).join(', ');
        return `
          <article class="ticket" data-booking="${b.id}">
            <div class="ticket-header">
              <div>
                <h4>${session.title}</h4>
                <span class="ticket-number">№ ${b.id.slice(-6).toUpperCase()}</span>
              </div>
            </div>
            <p>${b.time} · ${b.dateLabel}</p>
            <p class="ticket-seats">${seatsStr}</p>
            <div class="ticket-bottom">
              <span class="ticket-total">${formatPrice(b.total)}</span>
              <button type="button" class="cancel-button" data-cancel="${b.id}">Отменить</button>
            </div>
          </article>`;
      })
      .join('');
  }

  function hideMessages() {
    els.confirmError.hidden = true;
    els.confirmSuccess.hidden = true;
  }

  // ——— Actions ———
  function selectSession(id) {
    if (id === activeSessionId) return;
    activeSessionId = id;
    selectedSeats.clear();
    renderSessions();
    renderHall();
    renderSelection();
    // Smooth scroll to hall on mobile
    if (window.matchMedia('(max-width: 740px)').matches) {
      $('#hall')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleSeat(key) {
    const occupied = getOccupiedForSession(activeSessionId);
    if (occupied.has(key)) return;
    if (!isSeatVisible(key, occupied)) return;

    if (selectedSeats.has(key)) {
      selectedSeats.delete(key);
    } else {
      selectedSeats.add(key);
    }
    // Re-render only affected UI efficiently enough for 48 seats
    renderHall();
    renderSelection();
  }

  function confirmBooking() {
    hideMessages();
    if (selectedSeats.size === 0) {
      showError('Выбери хотя бы одно место.');
      return;
    }

    const occupied = getOccupiedForSession(activeSessionId);
    const conflict = [...selectedSeats].filter((s) => occupied.has(s));
    if (conflict.length) {
      showError(`Места уже заняты: ${conflict.join(', ')}. Обнови схему.`);
      selectedSeats = new Set([...selectedSeats].filter((s) => !occupied.has(s)));
      renderHall();
      renderSelection();
      return;
    }

    const session = getActiveSession();
    const total = calcTotal();
    const booking = {
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sessionId: session.id,
      title: session.title,
      time: session.time,
      year: session.year,
      seats: [...selectedSeats],
      total,
      createdAt: Date.now(),
      dateLabel: new Date().toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };

    bookings.push(booking);
    saveBookings();
    selectedSeats.clear();

    renderHall();
    renderSelection();
    renderBookings();

    els.confirmSuccess.hidden = false;
    els.confirmSuccess.textContent = `Готово! Билет на «${session.title}» оформлен.`;
    els.confirmSuccess.focus?.();

    // Celebrate a bit
    els.confirmBtn.classList.add('is-success-flash');
    setTimeout(() => els.confirmBtn.classList.remove('is-success-flash'), 600);

    // Scroll to tickets on small screens
    if (window.matchMedia('(max-width: 740px)').matches) {
      setTimeout(() => {
        $('#my-bookings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
    }
  }

  function cancelBooking(id) {
    bookings = bookings.filter((b) => b.id !== id);
    saveBookings();
    renderHall();
    renderBookings();
    renderSelection();
  }

  function showError(msg) {
    els.confirmError.hidden = false;
    els.confirmError.textContent = msg;
    els.confirmError.focus?.();
  }

  function resetFilters() {
    filterPrice = '';
    filterFreeOnly = false;
    els.filterPrice.value = '';
    els.filterFree.checked = false;
    renderHall();
  }

  function resetDemo() {
    if (!confirm('Сбросить все бронирования в этом браузере?')) return;
    bookings = [];
    selectedSeats.clear();
    saveBookings();
    renderHall();
    renderSelection();
    renderBookings();
    hideMessages();
  }

  // ——— Events ———
  function bindEvents() {
    els.sessionTabs.addEventListener('click', (e) => {
      const card = e.target.closest('[data-session]');
      if (card) selectSession(card.dataset.session);
    });

    els.hallGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-seat]');
      if (btn && !btn.disabled) toggleSeat(btn.dataset.seat);
    });

    els.seatList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-seat]');
      if (btn && !btn.disabled) toggleSeat(btn.dataset.seat);
    });

    els.selectionContent.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove]');
      if (btn) {
        selectedSeats.delete(btn.dataset.remove);
        renderHall();
        renderSelection();
      }
    });

    els.confirmBtn.addEventListener('click', confirmBooking);
    els.mobileConfirm.addEventListener('click', confirmBooking);

    els.bookingsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cancel]');
      if (btn) cancelBooking(btn.dataset.cancel);
    });

    els.filterPrice.addEventListener('change', () => {
      filterPrice = els.filterPrice.value;
      renderHall();
    });

    els.filterFree.addEventListener('change', () => {
      filterFreeOnly = els.filterFree.checked;
      renderHall();
    });

    els.filterReset.addEventListener('click', resetFilters);
    els.resetDemo.addEventListener('click', resetDemo);

    // Keyboard: Enter/Space already handled by buttons
  }

  // ——— Init ———
  function init() {
    renderSessions();
    renderHall();
    renderSelection();
    renderBookings();
    bindEvents();

    // Subtle entrance for hero details
    document.body.classList.add('is-ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
