const express = require('express');
const calendar = require('../services/calendar');

const router = express.Router();

router.get('/calcom', (req, res) => {
  const url = calendar.getAuthUrl();
  res.redirect(url);
});

router.get('/status', (req, res) => {
  res.json({ authenticated: calendar.isAuthenticated() });
});

module.exports = router;
