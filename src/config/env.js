require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  baseUrl: process.env.BASE_URL || 'http://localhost:3000',
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER,
    whatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER,
  },
  nabrah: {
    apiKey: process.env.NABRAH_API_KEY,
    baseUrl: process.env.NABRAH_BASE_URL || 'https://api.nabrah.ai/v1',
    defaultVoice: process.env.NABRAH_DEFAULT_VOICE || 'saudi_male_1',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
  },
  calcom: {
    apiKey: process.env.CALCOM_API_KEY,
    baseUrl: process.env.CALCOM_BASE_URL || 'https://api.cal.com/v2',
    username: process.env.CALCOM_USERNAME || '',
    eventTypeId: process.env.CALCOM_EVENT_TYPE_ID || '1',
    eventTypeSlug: process.env.CALCOM_EVENT_TYPE_SLUG || 'appointment',
  },
};
