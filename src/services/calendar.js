const config = require('../config/env');

const BASE_URL = config.calcom.baseUrl || 'https://api.cal.com/v2';
const API_KEY = config.calcom.apiKey;

async function calcomRequest(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
      'cal-api-version': '2024-08-13',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Cal.com API error (${res.status}): ${error}`);
  }

  return res.json();
}

function getAuthUrl() {
  return `${config.calcom.baseUrl || 'https://app.cal.com'}/${config.calcom.username}`;
}

function isAuthenticated() {
  return !!API_KEY;
}

async function getAvailableSlots(date) {
  const startTime = `${date}T09:00:00.000Z`;
  const endTime = `${date}T17:00:00.000Z`;

  const data = await calcomRequest(
    `/slots?startTime=${startTime}&endTime=${endTime}&eventTypeSlug=${config.calcom.eventTypeSlug}`
  );

  const slots = [];
  const slotsData = data.data?.slots || data.slots || {};

  for (const [day, daySlots] of Object.entries(slotsData)) {
    for (const slot of daySlots) {
      slots.push({
        start: new Date(slot.time || slot.start),
        end: new Date(new Date(slot.time || slot.start).getTime() + 30 * 60000),
      });
    }
  }

  return slots;
}

async function bookAppointment({ summary, description, startTime, endTime, attendeeEmail }) {
  const data = await calcomRequest('/bookings', {
    method: 'POST',
    body: {
      eventTypeId: parseInt(config.calcom.eventTypeId),
      start: new Date(startTime).toISOString(),
      attendee: {
        name: summary,
        email: attendeeEmail || 'guest@example.com',
        timeZone: 'Asia/Riyadh',
      },
      metadata: {
        description: description || '',
      },
    },
  });

  return {
    id: data.data?.id || data.id,
    htmlLink: data.data?.meetingUrl || '',
    summary,
    start: { dateTime: startTime },
    end: { dateTime: endTime },
  };
}

async function listUpcomingAppointments(maxResults = 10) {
  const data = await calcomRequest(
    `/bookings?status=upcoming&take=${maxResults}`
  );

  const bookings = data.data?.bookings || data.data || [];
  return bookings.map((b) => ({
    id: b.id,
    summary: b.title || b.eventType?.title || 'موعد',
    start: { dateTime: b.startTime || b.start },
    end: { dateTime: b.endTime || b.end },
    attendees: b.attendees || [],
  }));
}

async function handleCallback(code) {
  return { message: 'Cal.com uses API key, no OAuth callback needed' };
}

module.exports = {
  getAuthUrl,
  handleCallback,
  isAuthenticated,
  getAvailableSlots,
  bookAppointment,
  listUpcomingAppointments,
};
