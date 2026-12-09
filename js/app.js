const SHORT_MILESTONE_SCREENS = new Set([2, 10, 20]);

const state = {
  stepIndex: 0,
  answers: {},
  leadSubmitted: false,
  paywallReachedSent: false,
  checkoutClickedSent: false,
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

function hasAnyContact(contacts = state.contacts) {
  return Object.values(contacts || {}).some((val) => Boolean(String(val || "").trim()));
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
  if (!SHORT_MILESTONE_SCREENS.has(numericId)) return;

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
  // A screen may provide answer-specific expert replies.
  // The key is the answer selected on the screen specified by quoteAnswerScreen.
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

function renderScreen() {
  const screen = FUNNEL_CONFIG.screens[state.stepIndex];
  renderHeader(screen);
  trackScreenCompleted(screen.id);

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
    return;
  }

  if (screen.type === "lead") {
    const hasExtra = Boolean(
      state.contacts.telegram ||
      state.contacts.phone ||
      state.contacts.viber ||
      state.contacts.whatsapp
    );

    const reviews = FUNNEL_CONFIG.reviews || [];
    const reviewsTitle =
      FUNNEL_CONFIG.reviewsTitle ||
      "Отзывы мам, прошедших программу по авторской методике, чьи дети заговорили";

    const reviewsHtml = reviews.length
      ? `
        <div class="reviews-section" aria-label="Отзывы родителей">
          <p class="reviews-title">${reviewsTitle}</p>
          <div class="reviews-list">
            ${reviews
              .map(
                (item, idx) => `
              <figure class="review-card">
                <img
                  src="${item.src}"
                  alt="${item.alt || `Отзыв ${idx + 1}`}"
                  loading="lazy"
                  onerror="this.closest('.review-card').classList.add('is-broken')"
                />
              </figure>
            `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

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
        ${reviewsHtml}
        <button type="button" id="goToPaywallBtn" class="primary-btn">${screen.nextToPayText}</button>
      </div>
    `;

    screenRoot.querySelectorAll(".review-card").forEach((card) => {
      card.addEventListener("click", () => {
        const img = card.querySelector("img");
        if (!img || card.classList.contains("is-broken")) return;
        const modal = document.createElement("div");
        modal.className = "review-lightbox";
        modal.innerHTML = `
          <div class="review-lightbox-inner" role="dialog" aria-modal="true">
            <button type="button" class="review-lightbox-close" aria-label="Закрыть">✕</button>
            <img src="${img.src}" alt="${img.alt}" />
          </div>
        `;
        modal.addEventListener("click", (ev) => {
          if (ev.target === modal || ev.target.closest(".review-lightbox-close")) {
            modal.remove();
          }
        });
        document.body.appendChild(modal);
      });
    });

    document.getElementById("leadForm").addEventListener("submit", async (e) => {
      e.preventDefault();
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
    return;
  }

  if (screen.type === "paywall") {
    const equivalentsHtml = (screen.priceEquivalents || [])
      .map((line) => `<div>${line}</div>`)
      .join("");

    const notesList = Array.isArray(screen.priceNotes)
      ? screen.priceNotes
      : screen.priceNote
        ? [screen.priceNote]
        : [];

    const notesHtml = notesList
      .map((note) => `<p class="subcopy price-note-item">${note}</p>`)
      .join("");

    screenRoot.innerHTML = `
      ${renderExpertBlock(screen)}
      <h1 class="question-title">${screen.question}</h1>
      <p class="subcopy">${screen.description}</p>
      <div class="price-box">
        <div class="price-top-row">
          <span class="subcopy">${screen.priceHeader || "Стоимость полного доступа"}</span>
          ${screen.promoBadge ? `<span class="promo-pill">${screen.promoBadge}</span>` : ""}
        </div>
        <div class="price-anchor-row">
          <span class="price-tag new-price-tag">${screen.priceLabel}</span>
          ${screen.oldPriceLabel ? `<span class="old-price-anchor">${screen.oldPriceLabel}</span>` : ""}
        </div>
        ${equivalentsHtml ? `<div class="price-equivalents">${equivalentsHtml}</div>` : ""}
        ${notesHtml}
      </div>
      <a class="pay-btn" href="${FUNNEL_CONFIG.paywallUrl}" target="_blank" rel="noopener noreferrer">${screen.payButtonText}</a>
    `;

    const payBtn = screenRoot.querySelector(".pay-btn");
    if (payBtn) {
      payBtn.addEventListener("click", () => {
        if (state.checkoutClickedSent || !hasAnyContact(state.contacts)) return;
        state.checkoutClickedSent = true;
        sendCheckoutClickToTelegram(getLongPushPayload())
          .catch((err) => console.error(err));
      });
    }
  }
}

backBtn.addEventListener("click", () => {
  if (state.stepIndex > 0) {
    state.stepIndex -= 1;
    renderScreen();
  }
});

renderScreen();
