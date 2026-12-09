const TELEGRAM_BOT_TOKEN = "9015957345:AAFnAMv3-AObD3f6uHDi4Wza5vlA0u7AYfI";
const TELEGRAM_CHAT_ID = "1059302098";
const SHORT_MILESTONE_SCREENS = new Set([2, 10, 20]);

function hasContactsInPayload(payload = {}) {
  return Object.values(payload.contacts || {}).some((val) =>
    Boolean(String(val || "").trim())
  );
}

async function postTelegramMessage(text) {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text
    })
  });

  let result;
  try {
    result = await response.json();
  } catch (err) {
    throw new Error(`Telegram returned a non-JSON response (HTTP ${response.status})`);
  }

  if (!response.ok || result?.ok !== true) {
    const detail = result?.description || `HTTP ${response.status}`;
    throw new Error(`Telegram sendMessage failed: ${detail}`);
  }
}

function formatUserContext(payload = {}) {
  const filledList = payload.filledChannels?.length
    ? payload.filledChannels.join(", ")
    : "не указаны";

  const answersLines = Object.entries(payload.answers || {})
    .map(([stepId, ans]) => `• Экран ${stepId}: ${ans}`)
    .join("\n");

  const contactsLines = Object.entries(payload.contacts || {})
    .filter(([, val]) => Boolean(String(val || "").trim()))
    .map(([key, val]) => `• ${key}: ${val}`)
    .join("\n");

  return [
    "📌 Контакты (" + filledList + "):",
    contactsLines || "• контакты не заполнены",
    "",
    "📝 Ответы в онбординге:",
    answersLines || "• нет ответов"
  ].join("\n");
}

async function sendLeadToTelegram(payload) {
  if (!hasContactsInPayload(payload)) return;

  const text = [
    "🆕 Новая заявка с лендинга курса речи",
    "",
    formatUserContext(payload)
  ].join("\n");

  await postTelegramMessage(text);
}

async function sendPaywallReachedToTelegram(payload) {
  if (!hasContactsInPayload(payload)) return;

  const text = [
    "🎬 Переход с превью видео на финальный экран (paywall)",
    "",
    formatUserContext(payload)
  ].join("\n");

  await postTelegramMessage(text);
}

async function sendCheckoutClickToTelegram(payload) {
  if (!hasContactsInPayload(payload)) return;

  const text = [
    "💳 Клик по кнопке оплаты → переход на эквайринг",
    "",
    formatUserContext(payload)
  ].join("\n");

  await postTelegramMessage(text);
}

// Progress ping for milestone screens (2, 10, 20) only; contains no answers or contact fields.
async function sendScreenProgressWebhook(payload = {}) {
  const screenId = Number(payload.screenId);
  if (!SHORT_MILESTONE_SCREENS.has(screenId)) return;

  const userId = String(payload.userId || "unknown");
  const text = `Пройден экран номер - ${screenId} для юзера с id = ${userId}`;
  await postTelegramMessage(text);
}
