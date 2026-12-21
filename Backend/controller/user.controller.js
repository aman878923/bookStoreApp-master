import jwt from "jsonwebtoken";
import User from "../model/user.model.js";
import bcryptjs from "bcryptjs";
import PasswordValidator from "password-validator";
import { generateToken } from "../utils/jwt.js";
import { getWelcomeEmailTemplate } from "../utils/emailTemplates.js";
import { transporter } from "../config/nodemailer.js";
import { escapeHtml } from "../utils/sanitize.js";

// Create password validation schema
const schema = new PasswordValidator();
schema
  .is()
  .min(8)
  .is()
  .max(100)
  .has()
  .uppercase()
  .has()
  .lowercase()
  .has()
  .digits(2)
  .has()
  .symbols(1)
  .has()
  .not()
  .spaces();

const getPasswordErrorMessage = (validationResult) => {
  const errorMessages = {
    min: "Password must be at least 8 characters long",
    max: "Password is too long (maximum 100 characters)",
    uppercase: "Password must contain at least one uppercase letter",
    lowercase: "Password must contain at least one lowercase letter",
    digits: "Password must contain at least 2 numbers",
    symbols: "Password must contain at least 1 special character",
    spaces: "Password cannot contain spaces",
  };
  return validationResult.map(
    (error) => errorMessages[error.validation] || error.message
  );
};

export const signup = async (req, res) => {
  try {
    const { fullname, email, password } = req.body;

    if (!fullname || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const validationResult = schema.validate(password, { details: true });
    if (validationResult.length > 0) {
      return res.status(400).json({
        message: "Please check password requirements:",
        errors: getPasswordErrorMessage(validationResult),
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashPassword = await bcryptjs.hash(password, 10);
    const newUser = new User({
      fullname,
      email,
      password: hashPassword,
    });

    await newUser.save();

    // Generate JWT token
    const token = generateToken(newUser);

    // After successful user creation, send welcome email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Welcome to BookStore - Your Reading Journey Begins!",
      html: getWelcomeEmailTemplate(fullname),
    };

    await transporter.sendMail(mailOptions);

    res.status(201).json({
      success: true,
      message: "Signup successful! Welcome email sent.",
      token,
      user: {
        _id: newUser._id,
        fullname: newUser.fullname,
        email: newUser.email,
        role: newUser.role,
        profileImage: newUser.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Error during signup process" });
  }
};

// New method to get user count
export const getUserCount = async (req, res) => {
    try {
        const count = await User.countDocuments();
        res.status(200).json({ count });
    } catch (error) {
        res.status(500).json({ message: 'Error retrieving user count' });
    }
}
// user.controller.js



export const getRecentUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(10);
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Error fetching recent users" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcryptjs.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user);

    res.status(200).json({
      token,
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const isSafeHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { fullname, profileImage } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (fullname !== undefined) {
      if (typeof fullname !== "string" || fullname.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Full name must be at least 2 characters",
        });
      }
      user.fullname = fullname.trim();
    }

    if (profileImage !== undefined) {
      const trimmedImage = String(profileImage || "").trim();
      if (trimmedImage && !isSafeHttpUrl(trimmedImage)) {
        return res.status(400).json({
          success: false,
          message: "Profile image must be a valid http or https URL",
        });
      }
      user.profileImage = trimmedImage;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        _id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage || "",
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ success: false, message: "Error updating profile" });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const isMatch = await bcryptjs.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    const validationResult = schema.validate(newPassword, { details: true });
    if (validationResult.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please check password requirements:",
        errors: getPasswordErrorMessage(validationResult),
      });
    }

    user.password = await bcryptjs.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ success: false, message: "Error updating password" });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid email is required",
      });
    }

    const user = await User.findOne({ email: email.trim() });
    if (user) {
      const secret = `${process.env.JWT_SECRET}:${user.password}`;
      const resetToken = jwt.sign(
        { id: user._id.toString(), purpose: "password_reset" },
        secret,
        { expiresIn: "15m" }
      );

      const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
      const safeResetLink = escapeHtml(resetLink);
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user.email,
        subject: "BookStore - Password Reset Request",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #ec4899;">Reset Your Password</h2>
            <p>Hello ${escapeHtml(user.fullname)},</p>
            <p>Click the button below to reset your password. This link expires in 15 minutes.</p>
            <div style="text-align: center; margin: 24px 0;">
              <a href="${safeResetLink}" style="background-color: #ec4899; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Reset Password
              </a>
            </div>
            <p style="color: #666; font-size: 13px;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    }

    res.status(200).json({
      success: true,
      message: "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to process password reset request",
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required",
      });
    }

    const validationResult = schema.validate(newPassword, { details: true });
    if (validationResult.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please check password requirements:",
        errors: getPasswordErrorMessage(validationResult),
      });
    }

    const decodedUnverified = jwt.decode(token);
    if (!decodedUnverified?.id) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const user = await User.findById(decodedUnverified.id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    const secret = `${process.env.JWT_SECRET}:${user.password}`;
    const verified = jwt.verify(token, secret);
    if (verified.purpose !== "password_reset") {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token",
      });
    }

    user.password = await bcryptjs.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired reset token",
    });
  }
};
