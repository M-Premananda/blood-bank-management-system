import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/UserModel.js";
import dotenv from "dotenv";
dotenv.config();

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
const ALLOWED_ROLES = ["donor", "hospital", "admin"];

// Validate env variables
if (!JWT_SECRET) {
  console.error("FATAL: JWT_SECRET is not configured in environment variables");
  process.exit(1);
}

// Input validation middleware
const validateRegistration = (req, res, next) => {
  const { name, email, password, role, bloodType, hospitalInfo } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({
      success: false,
      message: "Name, email, password and role are required",
    });
  }

  if (!ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Role must be one of: ${ALLOWED_ROLES.join(", ")}`,
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters long",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid email address",
    });
  }

  // Role-specific checks
  if (role === "donor" && !bloodType) {
    return res.status(400).json({
      success: false,
      message: "Blood type is required for donors",
    });
  }

  if (role === "hospital" && (!hospitalInfo || !hospitalInfo.licenseNumber)) {
    return res.status(400).json({
      success: false,
      message: "License number is required for hospitals",
    });
  }

  next();
};

// Helper: create JWT
const createToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// REGISTER
router.post("/register", validateRegistration, async (req, res) => {
  try {
    const { name, email, password, role, phone, address, bloodType, healthInfo, hospitalInfo } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [
        { email },
        { "hospitalInfo.licenseNumber": hospitalInfo?.licenseNumber },
      ],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(409).json({
          success: false,
          message: "Email already registered",
        });
      } else {
        return res.status(409).json({
          success: false,
          message: "License number already registered",
        });
      }
    }

    // Prepare user object
    const userData = {
      name,
      email,
      password, // ⚠️ raw password since no bcrypt
      role,
      phone,
      address,
      isActive: true,
    };

    if (role === "donor") {
      userData.bloodType = bloodType;
      userData.healthInfo = healthInfo || {};
    }

    if (role === "hospital") {
      userData.hospitalInfo = {
        ...hospitalInfo,
      };
    }

    const user = new User(userData);
    await user.save();

    const userWithoutPassword = await User.findById(user._id).select("-password");
    const token = createToken(userWithoutPassword);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Register error:", error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(409).json({
        success: false,
        message: `${field} already registered`,
      });
    }

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({
        success: false,
        message: messages.join(", "),
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials or account inactive",
      });
    }

    // ⚠️ Just compare raw string
    if (password !== user.password) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const userWithoutPassword = await User.findById(user._id).select("-password");
    const token = createToken(userWithoutPassword);

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
});

// FORGOT PASSWORD
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Find user in any model
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "No account found with this email address" });
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = jwt.sign(
      { id: user._id, email: user.email, type: "password-reset" },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Store reset token and expiry
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // In a real app, you would send an email here
    // For now, we'll return the token in response
    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
      resetToken: resetToken, // For development/testing
      note: "In production, this would be sent via email"
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ 
      message: "Failed to process password reset", 
      error: error.message 
    });
  }
});

// RESET PASSWORD
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    // Find user by reset token
    const user = await User.findOne({ resetPasswordToken: token });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Check if token has expired
    if (user.resetPasswordExpires && Date.now() > user.resetPasswordExpires) {
      return res.status(400).json({ message: "Reset token has expired" });
    }

    // Hash new password
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password and clear reset fields
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successfully"
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ 
      message: "Failed to reset password", 
      error: error.message 
    });
  }
});

export default router;
