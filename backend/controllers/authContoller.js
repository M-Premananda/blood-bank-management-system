import bcrypt from "bcryptjs";
import Donor from "../models/donorModel.js";
import Facility from "../models/facilityModel.js";
import Admin from "../models/adminModel.js";
import jwt from "jsonwebtoken";

function formatRegisterError(error) {
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    if (field === "email") {
      return "This email is already registered. Please log in or use a different email.";
    }
    if (field === "registrationNumber") {
      return "This registration number is already in use.";
    }
    return "An account with these details already exists.";
  }
  if (error.name === "ValidationError") {
    return Object.values(error.errors)
      .map((e) => e.message)
      .join(" ");
  }
  return error.message || "Registration failed";
}

/**
 * REGISTER (Unified)
 */
export const register = async (req, res) => {
  try {
    const { role } = req.body; // donor | hospital | blood-lab

    if (!role) {
      return res.status(400).json({ message: "Role is required" });
    }

    let user;

    if (role === "donor") {
      const {
        fullName,
        email,
        password,
        phone,
        age,
        gender,
        bloodGroup,
        weight,
        address,
      } = req.body;

      if (!fullName || !email || !password || !phone || !age || !gender || !bloodGroup) {
        return res.status(400).json({
          message: "Please fill in all required donor fields.",
        });
      }

      const parsedWeight = weight != null && weight !== "" ? Number(weight) : undefined;
      if (parsedWeight != null && (Number.isNaN(parsedWeight) || parsedWeight < 45)) {
        return res.status(400).json({
          message: "Weight must be at least 45 kg to register as a donor.",
        });
      }

      // Donors can log in immediately; hospitals/labs still need admin approval
      user = await Donor.create({
        fullName,
        email,
        password,
        phone,
        age,
        gender,
        bloodGroup,
        weight: parsedWeight,
        address,
        role: "donor",
        status: "approved",
      });
    } else if (role === "hospital" || role === "blood-lab") {
      user = await Facility.create({
        ...req.body,
        role,
        facilityType: role,
      });
    } else {
      return res.status(400).json({ message: "Invalid role" });
    }

    // Decide redirect based on role
    const redirect =
      role === "donor"
        ? "/donor/dashboard"
        : "/"; // hospital/lab back to home after registration

    res.status(201).json({
      success: true,
      message:
        role === "donor"
          ? "Donor registered successfully! You can log in now."
          : "Facility registered successfully! Please wait for admin approval.",
      user: { id: user._id, email: user.email, role: user.role, status: user.status },
      redirect,
    });
  } catch (error) {
    console.error("❌ Registration Error:", error);
    const message = formatRegisterError(error);
    const status = error.name === "ValidationError" || error.code === 11000 ? 400 : 500;
    res.status(status).json({ message });
  }
};

/**
 * LOGIN (Unified)
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email and password are required" });

    const normalizedEmail = email.trim().toLowerCase();

    // Find user in any model
    let user =
      (await Donor.findOne({ email: normalizedEmail }).select("+password")) ||
      (await Admin.findOne({ email: normalizedEmail }).select("+password")) ||
      (await Facility.findOne({ email: normalizedEmail }).select("+password"));

    if (!user) {
      console.log(`❌ User not found for email: ${email}`);
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`✅ User found: ${email}, Role: ${user.role}`);

    if (!user.password) {
      return res.status(500).json({
        message: "Account password is missing. Please use Forgot Password or register again.",
      });
    }

    // Compare password with trim for consistency
    const isMatch = await bcrypt.compare(password.trim(), user.password);

    if (!isMatch) {
      console.log(`❌ Password mismatch for user: ${normalizedEmail}`);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    console.log(`✅ Password verified for user: ${normalizedEmail}`);

    const userRole = user.role;

    // 🚫 If facility not approved yet
    if (userRole === "hospital" || userRole === "blood-lab") {
      if (user.status === "pending") {
        return res.status(403).json({
          success: false,
          message:
            "Your facility is awaiting admin approval. Please wait before logging in.",
        });
      }
      if (user.status === "rejected") {
        return res.status(403).json({
          success: false,
          message:
            "Your facility registration has been rejected by admin. Contact support for details.",
        });
      }
    }

    // 🚫 If donor not approved yet
    if (userRole === "donor") {
      if (user.status === "pending") {
        return res.status(403).json({
          success: false,
          message:
            "Your donor account is awaiting admin approval. Please wait before logging in.",
        });
      }
      if (user.status === "rejected") {
        return res.status(403).json({
          success: false,
          message:
            "Your donor registration has been rejected by admin. Contact support for details.",
        });
      }
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not set in backend .env");
      return res.status(500).json({ message: "Server configuration error" });
    }

    // ✅ Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Save last login (skip full validation on donors to avoid login failures)
    user.lastLogin = new Date();
    if (userRole === "hospital" || userRole === "blood-lab") {
      if (!user.history) user.history = [];
      user.history.push({
        eventType: "Login",
        description: "Facility logged in successfully",
        date: new Date(),
      });
      if (user.history.length > 50) user.history = user.history.slice(-50);
      await user.save();
    } else {
      await Donor.updateOne({ _id: user._id }, { lastLogin: user.lastLogin });
    }

    // 🎯 Redirect logic
    let redirect = "/";
    if (user.role === "donor") redirect = "/donor";
    else if (user.role === "hospital") redirect = "/hospital";
    else if (user.role === "blood-lab") redirect = "/lab";
    else if (user.role === "admin") redirect = "/admin";

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: { id: user._id, email: user.email, role: user.role, status: user.status }, // ✅ status added
      redirect,
    });
  } catch (error) {
    console.error("🚨 Login Error:", error);
    res.status(500).json({
      message: error.message || "Login failed. Please try again.",
    });
  }
};

/**
 * FORGOT PASSWORD
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Find user in any model
    let user =
      (await Donor.findOne({ email })) ||
      (await Admin.findOne({ email })) ||
      (await Facility.findOne({ email }));

    if (!user) {
      return res.status(404).json({ message: "No account found with this email address" });
    }

    // Generate reset token (valid for 1 hour)
    const resetToken = jwt.sign(
      { id: user._id, email: user.email, type: "password-reset" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    // Store reset token and expiry
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // In a real app, you would send an email here
    // For now, we'll return the token in response for testing
    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
      resetToken: resetToken, // For development/testing
      note: "In production, this would be sent via email"
    });
  } catch (error) {
    console.error("❌ Forgot Password Error:", error);
    res.status(500).json({ 
      message: "Failed to process password reset", 
      error: error.message 
    });
  }
};

/**
 * RESET PASSWORD
 */
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    // Find user by reset token
    let user =
      (await Donor.findOne({ resetPasswordToken: token })) ||
      (await Admin.findOne({ resetPasswordToken: token })) ||
      (await Facility.findOne({ resetPasswordToken: token }));

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Check if token has expired
    if (user.resetPasswordExpires && Date.now() > user.resetPasswordExpires) {
      return res.status(400).json({ message: "Reset token has expired" });
    }

    // Hash new password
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
    console.error("❌ Reset Password Error:", error);
    res.status(500).json({ 
      message: "Failed to reset password", 
      error: error.message 
    });
  }
};

/**
 * PROFILE FETCH
 */
export const getProfile = async (req, res) => {
  try {
    let user;
    if (req.user.role === "donor") {
      user = await Donor.findById(req.user.id).select("-password");
    } else if (req.user.role === "admin") {
      user = await Admin.findById(req.user.id).select("-password");
    } else {
      user = await Facility.findById(req.user.id).select("-password");
    }

    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({ user });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching profile", error: error.message });
  }
};
