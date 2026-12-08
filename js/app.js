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

function renderHeader(screen) {
  const total = FUNNEL_CONFIG.screens.length;
  stepCounter.textContent = `${screen.id} / ${total}`;
  progressBar.style.width = `${(screen.id / total) * 100}%`;
  backBtn.disabled = state.stepIndex === 0;
}

function renderExpertBlock(screen) {
  return `
    <div class="expert-header">
      <img
        class="expert-photo"
        src="${screen.photo}"
        alt="Эксперт-дефектолог"
        onerror="this.style.display='none'"
      />
      <div class="quote-bubble">${screen.quote}</div>
    </div>
  `;
}

function renderScreen() {
  const screen = FUNNEL_CONFIG.screens[state.stepIndex];
  renderHeader(screen);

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
          <div class="reviews-header">
            <p class="reviews-title">${reviewsTitle}</p>
            <div class="reviews-controls">
              <button type="button" id="prevReviewBtn" class="review-nav-btn" aria-label="Предыдущий отзыв">‹</button>
              <span id="reviewCounter" class="review-counter">1 / ${reviews.length}</span>
              <button type="button" id="nextReviewBtn" class="review-nav-btn" aria-label="Следующий отзыв">›</button>
            </div>
          </div>
          <div id="reviewsTrack" class="reviews-track">
            ${reviews
              .map(
                (item, idx) => `
              <figure class="review-card" data-review-index="${idx}">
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
          <div id="reviewDots" class="review-dots">
            ${reviews
              .map(
                (_, idx) =>
                  `<button type="button" class="review-dot ${idx === 0 ? "active" : ""}" data-dot-index="${idx}" aria-label="Отзыв ${idx + 1}"></button>`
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

    let activeReviewIdx = 0;
    const track = document.getElementById("reviewsTrack");
    const counterEl = document.getElementById("reviewCounter");
    const prevBtn = document.getElementById("prevReviewBtn");
    const nextBtn = document.getElementById("nextReviewBtn");
    const dots = Array.from(screenRoot.querySelectorAll(".review-dot"));
    const cards = Array.from(screenRoot.querySelectorAll(".review-card"));

    function setActiveReview(index, scrollSmooth = true) {
      if (!cards.length) return;
      const clamped = Math.max(0, Math.min(cards.length - 1, index));
      activeReviewIdx = clamped;

      if (counterEl) {
        counterEl.textContent = `${clamped + 1} / ${cards.length}`;
      }
      dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === clamped);
      });
      if (track && cards[clamped]) {
        track.scrollTo({
          left: cards[clamped].offsetLeft - track.offsetLeft,
          behavior: scrollSmooth ? "smooth" : "auto"
        });
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => setActiveReview(activeReviewIdx - 1));
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => setActiveReview(activeReviewIdx + 1));
    }
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        setActiveReview(Number(dot.dataset.dotIndex || 0));
      });
    });

    if (track && cards.length) {
      let scrollTimer = null;
      track.addEventListener(
        "scroll",
        () => {
          clearTimeout(scrollTimer);
          scrollTimer = setTimeout(() => {
            const currentLeft = track.scrollLeft;
            let closestIdx = 0;
            let minDiff = Infinity;
            cards.forEach((card, idx) => {
              const diff = Math.abs(card.offsetLeft - track.offsetLeft - currentLeft);
              if (diff < minDiff) {
                minDiff = diff;
                closestIdx = idx;
              }
            });
            activeReviewIdx = closestIdx;
            if (counterEl) {
              counterEl.textContent = `${closestIdx + 1} / ${cards.length}`;
            }
            dots.forEach((dot, i) => {
              dot.classList.toggle("active", i === closestIdx);
            });
          }, 80);
        },
        { passive: true }
      );
    }

    cards.forEach((card) => {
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
        const closeModal = () => modal.remove();
        modal.addEventListener("click", (ev) => {
          if (ev.target === modal || ev.target.closest(".review-lightbox-close")) {
            closeModal();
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

      try {
        await sendLeadToTelegram({
          contacts: state.contacts,
          filledChannels: state.filledChannels,
          answers: state.answers
        });
      } catch (err) {
        console.error(err);
      }

      state.leadSubmitted = true;
      submitBtn.disabled = false;
      submitBtn.textContent = screen.submitText;
      submitBtn.style.display = "none";
      document.getElementById("demoContainer").style.display = "flex";
      requestAnimationFrame(() => setActiveReview(0, false));
    });

    const goPayBtn = document.getElementById("goToPaywallBtn");
    if (goPayBtn) {
      goPayBtn.addEventListener("click", () => {
        if (!state.paywallReachedSent) {
          state.paywallReachedSent = true;
          sendPaywallReachedToTelegram({
            contacts: state.contacts,
            filledChannels: state.filledChannels,
            answers: state.answers
          }).catch((err) => console.error(err));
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

    // <-- ВОТ СЮДА ВСТАВЛЯЕТСЯ ОБРАБОТЧИК КЛИКА ПО КНОПКЕ ОПЛАТЫ
    const payBtn = screenRoot.querySelector(".pay-btn");
    if (payBtn) {
      payBtn.addEventListener("click", () => {
        if (state.checkoutClickedSent) return;
        state.checkoutClickedSent = true;
        sendCheckoutClickToTelegram({
          contacts: state.contacts,
          filledChannels: state.filledChannels,
          answers: state.answers
        }).catch((err) => console.error(err));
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