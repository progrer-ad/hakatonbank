const { User, RefreshToken, AuditLog } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { generateAccessToken, generateRefreshToken } = require('../utils/token');
const logger = require('../config/logger');

const register = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      email,
      password_hash,
      role: role || 'USER'
    });

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token
    await RefreshToken.create({
      user_id: user.id,
      token_hash: await bcrypt.hash(refreshToken, 10),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      message: 'User registered successfully',
      accessToken,
      user: { id: user.id, email: user.email, role: user.role }
    });
  } catch (error) {
    logger.error('Registration error: %o', error);
    res.status(500).json({ message: 'Error registering user' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      await AuditLog.create({
        action: 'LOGIN_FAILURE',
        resource: 'AUTH',
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      });
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await AuditLog.create({
        user_id: user.id,
        action: 'LOGIN_FAILURE',
        resource: 'AUTH',
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      });
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Remove old refresh tokens (optional, or keep for multi-device)
    // For now, let's just add the new one
    await RefreshToken.create({
      user_id: user.id,
      token_hash: await bcrypt.hash(refreshToken, 10),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(200).json({
      message: 'Login successful',
      accessToken,
      user: { id: user.id, email: user.email, role: user.role }
    });
  } catch (error) {
    logger.error('Login error: %o', error);
    res.status(500).json({ message: 'Error logging in' });
  }
};

const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

const setup2FA = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const secret = speakeasy.generateSecret({ name: `Antigravity (${user.email})` });
    
    // Save secret to user (but don't enable yet)
    await user.update({ two_fa_secret: secret.base32 });

    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      qrCode: qrCodeUrl,
      secret: secret.base32
    });
  } catch (error) {
    logger.error('2FA setup error: %o', error);
    res.status(500).json({ message: 'Error setting up 2FA' });
  }
};

const verify2FA = async (req, res) => {
  try {
    const { token } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const verified = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: 'base32',
      token
    });

    if (verified) {
      await user.update({ is_2fa_enabled: true });
      return res.json({ message: '2FA verified and enabled successfully' });
    } else {
      return res.status(400).json({ message: 'Invalid 2FA token' });
    }
  } catch (error) {
    logger.error('2FA verification error: %o', error);
    res.status(500).json({ message: 'Error verifying 2FA' });
  }
};

const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
      return res.status(401).json({ message: 'Refresh token missing' });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const { id } = decoded;
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Check if token exists in DB and is not revoked
    const storedToken = await RefreshToken.findOne({ 
      where: { user_id: id, is_revoked: false },
      order: [['created_at', 'DESC']]
    });

    if (!storedToken) {
      return res.status(401).json({ message: 'Refresh token revoked or not found' });
    }

    // Token reuse detection (simplified: just compare)
    const isValid = await bcrypt.compare(refreshToken, storedToken.token_hash);
    if (!isValid) {
      // Potentially compromised! Revoke all tokens for this user?
      await RefreshToken.update({ is_revoked: true }, { where: { user_id: id } });
      return res.status(401).json({ message: 'Refresh token reuse detected' });
    }

    // Rotate token
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Update DB
    await RefreshToken.create({
      user_id: id,
      token_hash: await bcrypt.hash(newRefreshToken, 10),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    // Revoke old token
    await storedToken.update({ is_revoked: true });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({ accessToken: newAccessToken });
  } catch (error) {
    logger.error('Refresh token error: %o', error);
    res.status(500).json({ message: 'Error refreshing token' });
  }
};

const oauthCallback = async (req, res) => {
  try {
    const user = req.user;
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    await RefreshToken.create({
      user_id: user.id,
      token_hash: await bcrypt.hash(refreshToken, 10),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    // Redirect to frontend with access token in URL (temporary, for client to store)
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/callback?token=${accessToken}`);
  } catch (error) {
    logger.error('OAuth callback error: %o', error);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?error=oauth_failed`);
  }
};

const updateProfile = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await user.update({ email });
    res.json({ message: 'Profile updated successfully', user: { id: user.id, email: user.email, role: user.role } });
  } catch (error) {
    logger.error('Profile update error: %o', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password incorrect' });
    }

    const salt = await bcrypt.genSalt(12);
    const password_hash = await bcrypt.hash(newPassword, salt);
    await user.update({ password_hash });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    logger.error('Password change error: %o', error);
    res.status(500).json({ message: 'Error changing password' });
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      // In a real app, we'd revoke it in DB
      // await RefreshToken.update({ is_revoked: true }, { where: { ... } });
    }
    res.clearCookie('refreshToken');
    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error logging out' });
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  setup2FA,
  verify2FA,
  updateProfile,
  changePassword,
  oauthCallback
};
