import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import Dealer from '../models/dealer.model.js';
import { generateOTP, otpExpiry } from '../utils/otp.js';
import { sendOTPViaDLT } from '../utils/dltService.js';

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const JWT_EXPIRES_IN = '7d';

function signToken(dealer) {
  return jwt.sign({ id: dealer._id, email: dealer.email, phone: dealer.phone }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export async function register(req, res) {
  try {
    const { email, phone, password } = req.body;
    if (!email || !phone || !password) return res.status(400).json({ message: 'Missing fields' });

    const existing = await Dealer.findOne({ $or: [{ email }, { phone }] });
    if (existing) return res.status(409).json({ message: 'Email or phone already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateOTP();
    const dealer = new Dealer({ email, phone, passwordHash, otp, otpExpires: otpExpiry(5) });
    await dealer.save();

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
    const dealer = await Dealer.findOne({ phone });
    if (!dealer) return res.status(404).json({ message: 'Dealer not found' });

    // If otp or otpExpires missing, or explicitly expired -> remove the unverified registration
    //  if (!dealer.otp || !dealer.otpExpires || new Date() > dealer.otpExpires)
      //
    if ((dealer.otpExpires && new Date() > dealer.otpExpires)) {
      await Dealer.deleteOne({ _id: dealer._id }).catch(() => {});
      return res.status(400).json({ message: 'OTP expired or not set; registration removed. Please register again.' });
    }

    if (dealer.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    // dealer.isVerified = true;
    dealer.otp = undefined;
    dealer.otpExpires = undefined;
    await dealer.save();

    const token = signToken(dealer);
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

    const dealer = await Dealer.findOne({ email });
    if (!dealer) return res.status(404).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, dealer.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    // if (!dealer.isVerified) return res.status(403).json({ message: 'Please verify your account first' });

    const token = signToken(dealer);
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
    const dealer = await Dealer.findOne({ phone });
    if (!dealer) return res.status(404).json({ message: 'Dealer not found' });
    // if (!dealer.isVerified) return res.status(403).json({ message: 'Please verify registration first' });

    const otp = generateOTP();
    dealer.otp = otp;
    dealer.otpExpires = otpExpiry(5);
    await dealer.save();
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

    const dealer = await Dealer.findOne({ phone });
    if (!dealer) return res.status(404).json({ message: 'Dealer not found' });
    if (!dealer.otp || !dealer.otpExpires || new Date() > dealer.otpExpires) {
      dealer.otp = undefined;
      dealer.otpExpires = undefined;
      return res.status(400).json({ message: 'OTP expired or not set' });
    }
    if (dealer.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    dealer.otp = undefined;
    dealer.otpExpires = undefined;
    await dealer.save();

    const token = signToken(dealer);
    return res.status(200).json({ message: 'Login successful', token });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}
