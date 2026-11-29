const TELEGRAM_BOT_TOKEN = "9015957345:AAFnAMv3-AObD3f6uHDi4Wza5vlA0u7AYfI";
const TELEGRAM_CHAT_ID = "1059302098";

async function sendLeadToTelegram(payload) {
  const filledList = payload.filledChannels.length
    ? payload.filledChannels.join(", ")
    : "не указаны";

  const answersLines = Object.entries(payload.answers)
    .map(([stepId, ans]) => `• Экран ${stepId}: ${ans}`)
    .join("\n");

  const contactsLines = Object.entries(payload.contacts)
    .filter(([, val]) => Boolean(val))
    .map(([key, val]) => `• ${key}: ${val}`)
    .join("\n");

  const text = [
    "🆕 Новая заявка с лендинга курса речи",
    "",
    "📌 Заполненные каналы: " + filledList,
    contactsLines || "• контакты пустые",
    "",
    "📝 Ответы в онбординге:",
    answersLines || "• нет ответов"
  ].join("\n");

  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text
    })
  });

  if (!response.ok) {
    throw new Error(`Telegram API error: ${response.status}`);
  }
}