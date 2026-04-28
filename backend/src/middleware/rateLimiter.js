'use strict';

const rateLimit = require('express-rate-limit');

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max:      20,
  message:  { success: false, message: 'Too many upload requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

module.exports = uploadLimiter;
