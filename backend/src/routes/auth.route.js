const express = require('express');
const { validate, Joi } = require('@/utils/validationHelper');
const withDatabase = require('@/utils/withDatabase');
const Validation = require('@/config/validationSchema');
const loginUser = require('@/components/auth/loginUser');
const registerUser = require('@/components/auth/registerUser');

const router = express.Router();

// Signup / Register
router.post(
  '/signup',
  validate({
    body: Joi.object({
      name: Validation.name().required(),
      email: Validation.email().required(),
      password: Validation.password().required(),
    }),
  }),
  withDatabase(registerUser.controller),
);

// Login
router.post(
  '/login',
  validate({
    body: Joi.object({
      email: Validation.email().required(),
      password: Validation.password().required(),
    }),
  }),
  withDatabase(loginUser.controller),
);

module.exports = router;
