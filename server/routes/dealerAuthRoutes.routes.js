import express from 'express';
import { body } from 'express-validator';
import {
  register,
  verifyRegistrationOTP,
  loginWithEmail,
  sendLoginOTP,
  verifyLoginOTP
} from '../controllers/dealerAuthController.js';

const router = express.Router();

router.post('/register', [
  body('email').isEmail(),
  body('phone').isLength({ min: 6 }),
  body('password').isLength({ min: 6 })
], register);

router.post('/verify-register', verifyRegistrationOTP);

router.post('/login', loginWithEmail);

router.post('/send-login-otp', sendLoginOTP);
router.post('/verify-login-otp', verifyLoginOTP);

export default router;
