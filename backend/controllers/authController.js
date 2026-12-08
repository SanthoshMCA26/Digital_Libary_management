const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const { sendMail } = require("../config/mailer");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function buildCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production",
    maxAge: 24 * 60 * 60 * 1000,
  };
}

exports.register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, mobile, gender } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    mobile,
    gender,
    role: "member",
  });

  sendMail({
    to: user.email,
    subject: "Welcome to Digital Library",
    text: `Hello ${user.firstName}, your Digital Library member account has been created successfully.`,
  }).catch((err) => console.warn("[Mailer] Welcome email failed:", err.message));

  res.status(201).json({
    success: true,
    message: "Account created successfully!",
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      mobile: user.mobile,
      gender: user.gender,
      role: user.role,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password.", 401);
  }

  if (user.role !== role) {
    throw new AppError(
      `This account is registered as "${user.role}", not "${role}".`,
      403
    );
  }

  const token = signToken(user);
  res.cookie("token", token, buildCookieOptions());

  res.status(200).json({
    success: true,
    message:
      user.role === "admin"
        ? "Admin login successful! Redirecting..."
        : "Student login successful! Redirecting...",
    token,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
    },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production",
  });
  res.status(200).json({
    success: true,
    message: "Logged out successfully.",
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});
