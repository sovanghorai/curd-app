import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { generateOTP, otpExpiry } from '../utils/otp.js';
import { sendOTPViaDLT } from '../utils/dltService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const JWT_EXPIRES_IN = '7d';

function signToken(user) {
  return jwt.sign({ id: user._id, email: user.email, phone: user.phone }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export async function register(req, res) {
  try {
    const { email, phone, password } = req.body;
    if (!email || !phone || !password) return res.status(400).json({ message: 'Missing fields' });

    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) return res.status(409).json({ message: 'Email or phone already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateOTP();
    const user = new User({ email, phone, passwordHash, otp, otpExpires: otpExpiry(5) });
    await user.save();

    await sendOTPViaDLT(phone, otp);

    return res.status(200).json({ message: 'Registration initiated, OTP sent to phone' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

export async function verifyRegistrationOTP(req, res) {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ message: 'Missing phone or otp' });

    const user = await User.findOne({ phone });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isVerified) return res.status(400).json({ message: 'User already verified' });
    if (!user.otp || !user.otpExpires || new Date() > user.otpExpires) return res.status(400).json({ message: 'OTP expired or not set' });
    if (user.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = signToken(user);
    return res.status(200).json({ message: 'Registration verified', token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

export async function loginWithEmail(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Missing email or password' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    if (!user.isVerified) return res.status(403).json({ message: 'Please verify your account first' });

    const token = signToken(user);
    return res.status(200).json({ message: 'Login successful', token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

export async function sendLoginOTP(req, res) {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ message: 'Missing phone' });
    const user = await User.findOne({ phone });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.isVerified) return res.status(403).json({ message: 'Please verify registration first' });

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = otpExpiry(5);
    await user.save();
    await sendOTPViaDLT(phone, otp);
    return res.status(200).json({ message: 'Login OTP sent' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

export async function verifyLoginOTP(req, res) {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ message: 'Missing phone or otp' });

    const user = await User.findOne({ phone });
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.otp || !user.otpExpires || new Date() > user.otpExpires) return res.status(400).json({ message: 'OTP expired or not set' });
    if (user.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    const token = signToken(user);
    return res.status(200).json({ message: 'Login successful', token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}
