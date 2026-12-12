const state = {
  stepIndex: 0,
  answers: {},
  leadSubmitted: false,
  paywallReachedSent: false,
  checkoutClickedSent: false,
  reviewIndex: 0,
  contacts: {
    email: "",
    telegram: "",
    phone: "",
    viber: "",
    whatsapp: ""
  },
  filledChannels: []
};

const screenRoot = document.getElementById("screenRoot");
const progressBar = document.getElementById("progressBar");
const stepCounter = document.getElementById("stepCounter");
const backBtn = document.getElementById("backBtn");

function clearPressedStates() {
  document.querySelectorAll(".is-pressed").forEach((el) => {
    el.classList.remove("is-pressed");
  });
}

function bindPressFeedback(root = document) {
  if (!root) return;
  const buttons = root.querySelectorAll(
    ".option-btn, .primary-btn, .pay-btn, .back-btn, .carousel-btn"
  );

  buttons.forEach((btn) => {
    if (btn.dataset.pressBound === "1") return;
    btn.dataset.pressBound = "1";

    const pressOn = () => {
      if (btn.disabled) return;
      btn.classList.add("is-pressed");
    };
    const pressOff = () => {
      btn.classList.remove("is-pressed");
    };

    btn.addEventListener("pointerdown", pressOn, { passive: true });
    btn.addEventListener("pointerup", pressOff, { passive: true });
    btn.addEventListener("pointercancel", pressOff, { passive: true });
    btn.addEventListener("pointerleave", pressOff, { passive: true });
  });
}

window.addEventListener("pointerup", clearPressedStates, { passive: true });
window.addEventListener("pointercancel", clearPressedStates, { passive: true });
window.addEventListener("blur", clearPressedStates);

function scrollToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function hasAnyContact(contacts = state.contacts) {
  return Object.values(contacts || {}).some((val) =>
    Boolean(String(val || "").trim())
  );
}

function getLongPushPayload() {
  return {
    contacts: state.contacts,
    filledChannels: state.filledChannels,
    answers: state.answers
  };
}

// Anonymous stable user ID and one progress ping per milestone screen per browser session.
function getAnalyticsUserId() {
  const key = "speechFunnelAnalyticsUserId";

  try {
    let id = localStorage.getItem(key);

    if (!id) {
      id = String(Math.floor(100000 + Math.random() * 900000));
      localStorage.setItem(key, id);
    }

    return id;
  } catch (err) {
    if (!state.analyticsUserId) {
      state.analyticsUserId = String(
        Math.floor(100000 + Math.random() * 900000)
      );
    }

    return state.analyticsUserId;
  }
}

function trackScreenCompleted(screenId) {
  const numericId = Number(screenId);
  if (![2, 10, 20].includes(numericId)) return;

  const sessionKey = `speechFunnelTrackedScreens:${numericId}`;
  try {
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, "1");
  } catch (err) {
    // If sessionStorage is blocked, still attempt the event.
  }

  sendScreenProgressWebhook({ screenId: numericId, userId: getAnalyticsUserId() })
    .catch((err) => console.error("Screen progress webhook failed:", err));
}

function renderHeader(screen) {
  const total = FUNNEL_CONFIG.screens.length;
  stepCounter.textContent = `${screen.id} / ${total}`;
  progressBar.style.width = `${(screen.id / total) * 100}%`;
  backBtn.disabled = state.stepIndex === 0;
}

function renderExpertBlock(screen) {
  const sourceScreenId = screen.quoteAnswerScreen || 14;
  const previousAnswer = state.answers[sourceScreenId];
  const expertQuote =
    (previousAnswer && screen.quoteByAnswer && screen.quoteByAnswer[previousAnswer]) ||
    screen.quote ||
    "";

  return `
    <div class="expert-header">
      <img
        class="expert-photo"
        src="${screen.photo}"
        alt="Эксперт-дефектолог"
        onerror="this.style.display='none'"
      />
      <div class="quote-bubble">${expertQuote}</div>
    </div>
  `;
}

function openReviewLightbox(src, alt) {
  clearPressedStates();
  const modal = document.createElement("div");
  modal.className = "review-lightbox";
  modal.innerHTML = `
    <div class="review-lightbox-inner" role="dialog" aria-modal="true">
      <button type="button" class="review-lightbox-close" aria-label="Закрыть">✕</button>
      <img src="${src}" alt="${alt}" />
    </div>
  `;
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal || ev.target.closest(".review-lightbox-close")) {
      modal.remove();
    }
  });
  document.body.appendChild(modal);
}

function renderReviewsCarousel() {
  const reviews = Array.isArray(FUNNEL_CONFIG.reviews) ? FUNNEL_CONFIG.reviews : [];
  if (!reviews.length) return "";

  const reviewsTitle =
    FUNNEL_CONFIG.reviewsTitle ||
    "Отзывы мам, прошедших программу по авторской методике, чьи дети заговорили";

  const safeIndex = ((state.reviewIndex % reviews.length) + reviews.length) % reviews.length;
  state.reviewIndex = safeIndex;
  const current = reviews[safeIndex];

  const dotsHtml = reviews
    .map(
      (_, idx) => `
        <button
          type="button"
          class="carousel-dot ${idx === safeIndex ? "is-active" : ""}"
          data-dot-index="${idx}"
          aria-label="Отзыв ${idx + 1}"
        ></button>
      `
    )
    .join("");

  return `
    <section class="reviews-section" aria-label="Отзывы родителей">
      <p class="reviews-title">${reviewsTitle}</p>
      <div class="reviews-carousel">
        <div class="reviews-viewport">
          <figure class="review-card" data-src="${current.src}" data-alt="${current.alt || `Отзыв ${safeIndex + 1}`}">
            <img
              src="${current.src}"
              alt="${current.alt || `Отзыв ${safeIndex + 1}`}"
              loading="lazy"
              onerror="this.closest('.review-card').classList.add('is-broken')"
            />
          </figure>
        </div>
        <div class="carousel-controls">
          <button type="button" id="prevReviewBtn" class="carousel-btn" aria-label="Предыдущий отзыв">←</button>
          <span id="reviewCounter" class="carousel-counter">${safeIndex + 1} / ${reviews.length}</span>
          <button type="button" id="nextReviewBtn" class="carousel-btn" aria-label="Следующий отзыв">→</button>
        </div>
        <div class="reviews-dots">${dotsHtml}</div>
      </div>
    </section>
  `;
}

function bindReviewsCarousel() {
  const reviews = Array.isArray(FUNNEL_CONFIG.reviews) ? FUNNEL_CONFIG.reviews : [];
  if (!reviews.length) return;

  const prevBtn = document.getElementById("prevReviewBtn");
  const nextBtn = document.getElementById("nextReviewBtn");
  const card = screenRoot.querySelector(".reviews-carousel .review-card");

  const updateCarousel = () => {
    clearPressedStates();
    const countEl = document.getElementById("reviewCounter");
    const dots = screenRoot.querySelectorAll(".carousel-dot");
    const safeIndex = ((state.reviewIndex % reviews.length) + reviews.length) % reviews.length;
    state.reviewIndex = safeIndex;
    const current = reviews[safeIndex];

    if (card) {
      card.classList.remove("is-broken");
      card.dataset.src = current.src;
      card.dataset.alt = current.alt || `Отзыв ${safeIndex + 1}`;
      const img = card.querySelector("img");
      if (img) {
        img.src = current.src;
        img.alt = current.alt || `Отзыв ${safeIndex + 1}`;
      }
    }

    if (countEl) {
      countEl.textContent = `${safeIndex + 1} / ${reviews.length}`;
    }

    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === safeIndex);
    });
  };

  prevBtn?.addEventListener("click", () => {
    state.reviewIndex = (state.reviewIndex - 1 + reviews.length) % reviews.length;
    updateCarousel();
  });

  nextBtn?.addEventListener("click", () => {
    state.reviewIndex = (state.reviewIndex + 1) % reviews.length;
    updateCarousel();
  });

  screenRoot.querySelectorAll(".carousel-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      state.reviewIndex = Number(dot.dataset.dotIndex) || 0;
      updateCarousel();
    });
  });

  card?.addEventListener("click", () => {
    if (card.classList.contains("is-broken")) return;
    const src = card.dataset.src;
    const alt = card.dataset.alt || "Отзыв";
    if (src) openReviewLightbox(src, alt);
  });
}

function renderPlanCard(plan, fallbackBadge, fallbackUrl) {
  const badgeText = plan.badge || fallbackBadge || "";
  const badgeHtml = badgeText ? `<span class="promo-pill">${badgeText}</span>` : "";
  const discountHtml = plan.discountLabel
    ? `<span class="promo-pill discount-pill">${plan.discountLabel}</span>`
    : "";
  const badgesRowHtml =
    badgeHtml || discountHtml
      ? `<div class="plan-badges">${badgeHtml}${discountHtml}</div>`
      : "";
  const oldPriceHtml = plan.oldPriceLabel
    ? `<span class="old-price-anchor">${plan.oldPriceLabel}</span>`
    : "";
  const eqHtml =
    typeof plan.equivalent === "string" && plan.equivalent.trim() !== ""
      ? `<div class="price-equivalents">${plan.equivalent.trim()}</div>`
      : "";
  const subtitleHtml = plan.subtitle
    ? `<p class="subcopy plan-subtitle">${plan.subtitle}</p>`
    : "";
  const cardClass = plan.featured ? "price-box plan-card is-featured" : "price-box plan-card";
  const btnClass = plan.featured ? "pay-btn is-featured-btn" : "pay-btn is-secondary-btn";
  const href = plan.payUrl || fallbackUrl;

  return `
    <div class="${cardClass}">
      <div class="price-top-row">
        <div class="price-anchor-row" style="margin: 0;">
          <span class="price-tag new-price-tag">${plan.priceLabel}</span>
          ${oldPriceHtml}
        </div>
        ${badgesRowHtml}
      </div>
      ${eqHtml}
      <h2 class="plan-title">${plan.title}</h2>
      ${subtitleHtml}
      <a
        class="${btnClass}"
        href="${href}"
        data-plan-id="${plan.id || ""}"
        target="_blank"
        rel="noopener noreferrer"
      >${plan.payButtonText}</a>
    </div>
  `;
}

function finalizeScreenRender() {
  bindPressFeedback(screenRoot);
  bindPressFeedback(document);
}

function renderScreen() {
  clearPressedStates();

  const screen = FUNNEL_CONFIG.screens[state.stepIndex];
  if (!screen) return;

  renderHeader(screen);
  trackScreenCompleted(screen.id);
  scrollToTop();

  if (screen.type === "quiz") {
    const currentAnswer = state.answers[screen.id];
    const buttonsHtml = screen.options
      .map((opt) => {
        const activeClass = currentAnswer === opt ? "selected" : "";
        return `<button type="button" class="option-btn ${activeClass}" data-opt="${encodeURIComponent(opt)}">${opt}</button>`;
      })
      .join("");

    screenRoot.innerHTML = `
      ${renderExpertBlock(screen)}
      <h1 class="question-title">${screen.question}</h1>
      <div class="options-list">${buttonsHtml}</div>
    `;

    screenRoot.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = decodeURIComponent(btn.dataset.opt);
        state.answers[screen.id] = chosen;
        state.stepIndex += 1;
        renderScreen();
      });
    });
    finalizeScreenRender();
    return;
  }

  if (screen.type === "info") {
    screenRoot.innerHTML = `
      ${renderExpertBlock(screen)}
      <h1 class="question-title">${screen.question}</h1>
      <p class="subcopy">${screen.description}</p>
      <button type="button" id="infoNextBtn" class="primary-btn">${screen.ctaText}</button>
    `;

    document.getElementById("infoNextBtn").addEventListener("click", () => {
      state.stepIndex += 1;
      renderScreen();
    });
    finalizeScreenRender();
    return;
  }

  if (screen.type === "lead") {
    const hasExtra = Boolean(
      state.contacts.telegram ||
      state.contacts.phone ||
      state.contacts.viber ||
      state.contacts.whatsapp
    );

    screenRoot.innerHTML = `
      ${renderExpertBlock(screen)}
      <h1 class="question-title">${screen.question}</h1>
      <p class="subcopy">${screen.description}</p>

      <form id="leadForm" class="field-group" novalidate>
        <div class="field-group">
          <label for="emailInput">E-mail</label>
          <input id="emailInput" type="email" placeholder="name@example.com" value="${state.contacts.email}" />
        </div>

        <details class="extra-contacts" ${hasExtra ? "open" : ""}>
          <summary>Выбрать другой способ связи (можно заполнить несколько)</summary>
          <div class="extra-fields">
            <div class="field-group">
              <label for="tgInput">Telegram (@username или номер)</label>
              <input id="tgInput" type="text" placeholder="@username" value="${state.contacts.telegram}" />
            </div>
            <div class="field-group">
              <label for="phoneInput">Телефон</label>
              <input id="phoneInput" type="tel" placeholder="+375 29 ..." value="${state.contacts.phone}" />
            </div>
            <div class="field-group">
              <label for="viberInput">Viber</label>
              <input id="viberInput" type="text" placeholder="Номер или ссылка Viber" value="${state.contacts.viber}" />
            </div>
            <div class="field-group">
              <label for="waInput">WhatsApp</label>
              <input id="waInput" type="text" placeholder="Номер WhatsApp" value="${state.contacts.whatsapp}" />
            </div>
          </div>
        </details>

        <p id="leadError" class="error-text"></p>
        <button
          type="submit"
          id="leadSubmitBtn"
          class="primary-btn"
          style="display: ${state.leadSubmitted ? "none" : "inline-flex"};"
        >${screen.submitText}</button>
      </form>

      <div id="demoContainer" class="demo-box" style="display: ${state.leadSubmitted ? "flex" : "none"};">
        ${FUNNEL_CONFIG.demoVideos
          .map(
            (v) => `
          <div>
            <p class="subcopy" style="color: var(--text); margin-bottom: 6px;">${v.title}</p>
            <iframe class="demo-video-frame" src="${v.url}" allowfullscreen loading="lazy"></iframe>
          </div>
        `
          )
          .join("")}
        <button type="button" id="goToPaywallBtn" class="primary-btn">${screen.nextToPayText}</button>
      </div>
    `;

    document.getElementById("leadForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      clearPressedStates();
      const errorEl = document.getElementById("leadError");
      const submitBtn = document.getElementById("leadSubmitBtn");

      const contacts = {
        email: document.getElementById("emailInput").value.trim(),
        telegram: document.getElementById("tgInput").value.trim(),
        phone: document.getElementById("phoneInput").value.trim(),
        viber: document.getElementById("viberInput").value.trim(),
        whatsapp: document.getElementById("waInput").value.trim()
      };

      const filledChannels = Object.entries(contacts)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k);

      if (filledChannels.length === 0) {
        errorEl.textContent = "Укажите хотя бы один способ связи — e-mail, телефон или мессенджер.";
        return;
      }

      if (contacts.email && !contacts.email.includes("@")) {
        errorEl.textContent = "Введите корректный e-mail или оставьте поле пустым и укажите другой контакт.";
        return;
      }

      errorEl.textContent = "";

      state.contacts = contacts;
      state.filledChannels = filledChannels;

      submitBtn.disabled = true;
      submitBtn.textContent = "Загрузка...";

      if (hasAnyContact(state.contacts)) {
        try {
          await sendLeadToTelegram(getLongPushPayload());
        } catch (err) {
          console.error(err);
        }
      }

      state.leadSubmitted = true;
      submitBtn.disabled = false;
      submitBtn.textContent = screen.submitText;
      submitBtn.style.display = "none";
      document.getElementById("demoContainer").style.display = "flex";
    });

    const goPayBtn = document.getElementById("goToPaywallBtn");
    if (goPayBtn) {
      goPayBtn.addEventListener("click", () => {
        if (!state.paywallReachedSent && hasAnyContact(state.contacts)) {
          state.paywallReachedSent = true;
          sendPaywallReachedToTelegram(getLongPushPayload())
            .catch((err) => console.error(err));
        }
        state.stepIndex += 1;
        renderScreen();
      });
    }
    finalizeScreenRender();
    return;
  }

  if (screen.type === "paywall") {
    const notesList = Array.isArray(screen.priceNotes)
      ? screen.priceNotes
      : screen.priceNote
        ? [screen.priceNote]
        : [];

    const notesHtml = notesList
      .map((note) => `<p class="subcopy price-note-item">${note}</p>`)
      .join("");

    const plans = Array.isArray(screen.plans) ? screen.plans : [];
    const plansHtml = plans
      .map((plan) => renderPlanCard(plan, screen.promoBadge, FUNNEL_CONFIG.paywallUrl))
      .join("");

    screenRoot.innerHTML = `
      ${renderExpertBlock(screen)}
      <h1 class="question-title">${screen.question}</h1>
      <p class="subcopy">${screen.description}</p>
      <div class="plans-list">
        ${plansHtml}
      </div>
      ${notesHtml ? `<div class="price-notes-block">${notesHtml}</div>` : ""}
      ${renderReviewsCarousel()}
    `;

    screenRoot.querySelectorAll(".pay-btn").forEach((payBtn) => {
      payBtn.addEventListener("click", () => {
        if (state.checkoutClickedSent || !hasAnyContact(state.contacts)) return;
        state.checkoutClickedSent = true;
        sendCheckoutClickToTelegram(getLongPushPayload())
          .catch((err) => console.error(err));
      });
    });

    bindReviewsCarousel();
    finalizeScreenRender();
  }
}

backBtn.addEventListener("click", () => {
  clearPressedStates();
  if (state.stepIndex > 0) {
    state.stepIndex -= 1;
    renderScreen();
  }
});

renderScreen();