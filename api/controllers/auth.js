import bcrypt from 'bcryptjs';
import { createError } from "../utils/error.js";
import jwt from "jsonwebtoken";
import { body, validationResult } from 'express-validator';
import dotenv from 'dotenv';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { supabase } from '../db/supabase.js';
import { serializeUser } from '../db/serialize.js';

dotenv.config();

export const register = [
  body('username', 'Username is required').notEmpty(),
  body('email', 'Please include a valid email').isEmail(),
  body('password', 'Password is required').notEmpty(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { data: existingUsername } = await supabase
        .from('users').select('id').eq('username', req.body.username).maybeSingle();
      if (existingUsername) {
        return res.status(400).json({ errors: [{ msg: 'Username is already taken' }] });
      }

      const { data: existingEmail } = await supabase
        .from('users').select('id').eq('email', req.body.email).maybeSingle();
      if (existingEmail) {
        return res.status(400).json({ errors: [{ msg: 'Email is already registered' }] });
      }

      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(req.body.password, salt);

      const { data: savedUser, error } = await supabase
        .from('users')
        .insert({
          username: req.body.username,
          email: req.body.email,
          password: hash,
          country: '',
          city: '',
          phone: '',
          img: '',
          is_admin: false,
        })
        .select()
        .single();
      if (error) throw error;

      return res.status(200).json(serializeUser(savedUser));
    } catch (error) {
      next(error);
    }
  }
];

export const login = [
  body('username', 'Username is required').notEmpty(),
  body('password', 'Password is required').notEmpty(),
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { data: user, error } = await supabase
        .from('users').select('*').eq('username', req.body.username).maybeSingle();
      if (error) throw error;
      if (!user) {
        return next(createError(404, 'User not found'));
      }

      const isPasswordCorrect = await bcrypt.compare(req.body.password, user.password);
      if (!isPasswordCorrect) {
        return next(createError(400, 'Wrong password or user name'));
      }

      const token = jwt.sign(
        { id: user.id, isAdmin: user.is_admin },
        process.env.JWT
      );

      // serializeUser strips the password; pull isAdmin out for the client contract.
      const { isAdmin, ...details } = serializeUser(user);

      res.cookie('access_token', token, { httpOnly: true })
        .status(200).json({ details, isAdmin });
    } catch (error) {
      next(error);
    }
  }
];

export const logout = (req, res) => {
  res.cookie('access_token', '', { expires: new Date(0), httpOnly: true });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

const generateOTP = () => {
  return crypto.randomBytes(3).toString('hex');
};

const sendEmail = async (email, subject, message) => {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
  const mailOptions = {
    from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
    to: email,
    subject,
    html: message
  };

  await transporter.sendMail(mailOptions);
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 3600000).toISOString();

    const { data: user, error } = await supabase
      .from('users')
      .update({ reset_password_otp: otp, reset_password_expires: otpExpiry })
      .eq('email', email)
      .select()
      .maybeSingle();
    if (error) throw error;

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const message = `<p>Your password reset OTP is: <strong>${otp}</strong></p>
           <p>It will be valid for 1 hour. Check your Spam or Trash folder if you cannot find the email.</p>`;
    await sendEmail(user.email, 'Password Reset OTP', message);

    res.status(200).json({ message: 'OTP sent to your email' });
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    const { data: user, error } = await supabase
      .from('users').select('*')
      .eq('email', email)
      .eq('reset_password_otp', otp)
      .gt('reset_password_expires', new Date().toISOString())
      .maybeSingle();
    if (error) throw error;

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    res.status(200).json({ message: 'OTP verified successfully', user: serializeUser(user) });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  const { email, newPassword } = req.body;

  try {
    const { data: user, error } = await supabase
      .from('users').select('id').eq('email', email).maybeSingle();
    if (error) throw error;

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(newPassword, salt);

    const { error: updateError } = await supabase
      .from('users')
      .update({
        password: hash,
        reset_password_otp: null,
        reset_password_expires: null,
      })
      .eq('id', user.id);
    if (updateError) throw updateError;

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    next(error);
  }
};
export const sendActivationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;

    const { data: user, error } = await supabase
      .from('users').select('*').eq('email', email).maybeSingle();
    if (error) throw error;
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.status === 'active') {
      return res.status(400).json({ message: 'Account is already active' });
    }

    const activationToken = crypto.randomBytes(20).toString('hex');
    const activationExpires = new Date(Date.now() + 3600000).toISOString(); // 1 hour

    const { error: updateError } = await supabase
      .from('users')
      .update({ activation_token: activationToken, activation_expires: activationExpires })
      .eq('id', user.id);
    if (updateError) throw updateError;

    const activationLink = `${process.env.CLIENT_URL}/activate/${activationToken}`;
    const message = `<p>Click the link to activate your account: <a href="${activationLink}">${activationLink}</a></p>`;
    await sendEmail(user.email, 'Account Activation', message);

    res.status(200).json({ message: 'Activation email sent. Please check your email to activate your account.' });
  } catch (error) {
    next(error);
  }
};
export const activateAccount = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { data: user, error } = await supabase
      .from('users').select('id')
      .eq('activation_token', token)
      .gt('activation_expires', new Date().toISOString())
      .maybeSingle();
    if (error) throw error;

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired activation token' });
    }

    const { error: updateError } = await supabase
      .from('users')
      .update({ status: 'active', activation_token: null, activation_expires: null })
      .eq('id', user.id);
    if (updateError) throw updateError;

    res.status(200).json({ message: 'Account activated successfully' });
  } catch (error) {
    next(error);
  }
};