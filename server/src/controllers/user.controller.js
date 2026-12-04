import UserModel from '../models/user.model.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import sendEmail from '../config/sendEmail.js';
import verifyEmailTemplate from '../utils/verifyEmailTemplate.js';
import generateAccessToken from '../utils/generateAccessToken.js';
import generateRefreshToken from '../utils/generateRefreshToken.js';
import { uploadAvatarToCloudinary } from '../utils/uploadToCloudinary.js';
import generateotp from '../utils/generateOtp.js';
import forgotPasswordTemplate from '../utils/forgotPasswordTemplate.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

const getCookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'None' : 'Lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    };
};

const sanitizeUserDoc = (doc) => {
    if (!doc) return null;
    const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    delete obj.password;
    delete obj.refresh_token;
    delete obj.forgot_password_otp;
    delete obj.forgot_password_expiry;
    if (Array.isArray(obj.paymentMethods)) {
        obj.paymentMethods = obj.paymentMethods.map((m) => {
            const copy = { ...m };
            delete copy.tokenHash;
            return copy;
        });
    }
    return obj;
};

const registerUser = async (req, res) => {
    try {
        const rawName = String(req.body?.name || '').trim();
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!rawName || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required",
                error: true,
                success: false
            });
        }

        if (rawName.length < 2 || rawName.length > 80) {
            return res.status(400).json({
                message: "Name must be between 2 and 80 characters",
                error: true,
                success: false
            });
        }

        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address",
                error: true,
                success: false
            });
        }

        if (!PASSWORD_REGEX.test(password)) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and include a letter and a number",
                error: true,
                success: false
            });
        }

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                message: "User with this email already exists",
                error: true,
                success: false
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = new UserModel({
            name: rawName,
            email,
            password: hashedPassword
        });

        const user = await newUser.save();

        const verifyEmailUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?code=${user._id}`;
        try {
            await sendEmail({
                to: email,
                subject: "Welcome to HomeDecor",
                html: verifyEmailTemplate({ name: rawName, url: verifyEmailUrl })
            });
        } catch (emailErr) {
            console.warn("Verification email skipped:", emailErr?.message);
        }

        return res.status(201).json({
            message: "User registered successfully",
            error: false,
            success: true,
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Registration failed",
            error: true,
            success: false
        });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const userId = req.query.code;
        if (!userId) {
            return res.status(400).json({
                message: "Verification code is required",
                error: true,
                success: false
            });
        }
        const user = await UserModel.findById(userId);
        if (!user) {
            return res.status(404).json({
                message: "User not found",
                error: true,
                success: false
            });
        }
        if (user.verify_email) {
            return res.json({
                message: "Email is already verified",
                error: false,
                success: true
            });
        }
        user.verify_email = true;
        await user.save();
        return res.json({
            message: "Email verified successfully",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Verification failed",
            error: true,
            success: false
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const password = String(req.body?.password || '');

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
                error: true,
                success: false
            });
        }

        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password",
                error: true,
                success: false
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password",
                error: true,
                success: false
            });
        }

        if (user.status !== "Active") {
            return res.status(403).json({
                message: `User account is ${user.status}. Please contact administrator.`,
                error: true,
                success: false
            });
        }

        const accessToken = await generateAccessToken(user._id);
        const refreshToken = await generateRefreshToken(user._id);
        user.last_login_date = new Date();
        user.refresh_token = refreshToken;
        await user.save();

        const cookieOpts = getCookieOptions();
        res.cookie('accessToken', accessToken, cookieOpts);
        res.cookie('refreshToken', refreshToken, cookieOpts);

        return res.status(200).json({
            message: "User logged in successfully",
            error: false,
            success: true,
            data: sanitizeUserDoc(user)
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Login failed",
            error: true,
            success: false
        });
    }
};

const refreshAccessToken = async (req, res) => {
    try {
        const token = req.cookies?.refreshToken;
        if (!token) {
            return res.status(401).json({ message: "Refresh token missing", error: true, success: false });
        }
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        const user = await UserModel.findById(decoded.id);
        if (!user || user.refresh_token !== token || user.status !== "Active") {
            return res.status(401).json({ message: "Invalid refresh session", error: true, success: false });
        }
        const newAccessToken = await generateAccessToken(user._id);
        res.cookie('accessToken', newAccessToken, getCookieOptions());
        return res.status(200).json({ success: true, message: "Token refreshed" });
    } catch {
        return res.status(401).json({ message: "Refresh token expired", error: true, success: false });
    }
};

const logoutUser = async (req, res) => {
    try {
        const userId = req.userId;
        await UserModel.findByIdAndUpdate(userId, { refresh_token: "" });
        const cookieOpts = getCookieOptions();
        res.clearCookie('accessToken', cookieOpts);
        res.clearCookie('refreshToken', cookieOpts);

        return res.status(200).json({
            message: "User logged out successfully",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Logout failed",
            error: true,
            success: false
        });
    }
};

const uploadAvatar = async (req, res) => {
    try {
        if (!req.file?.buffer) {
            return res.status(400).json({ message: "Avatar image file is required", error: true, success: false });
        }
        const result = await uploadAvatarToCloudinary(req.file.buffer);
        await UserModel.findByIdAndUpdate(req.userId, { avatar: result.secure_url });
        return res.status(200).json({
            message: "Avatar uploaded",
            success: true,
            url: result.secure_url,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, error: true, success: false });
    }
};

const updateUserDetails = async (req, res) => {
    try {
        const userId = req.userId;
        const name = req.body?.name !== undefined ? String(req.body.name).trim() : undefined;
        const mobile = req.body?.mobile !== undefined ? String(req.body.mobile).trim() : undefined;

        if (name === undefined && mobile === undefined) {
            return res.status(400).json({
                message: "At least one field (name or mobile) is required",
                error: true,
                success: false
            });
        }

        if (name !== undefined && (name.length < 2 || name.length > 80)) {
            return res.status(400).json({
                message: "Name must be between 2 and 80 characters",
                error: true,
                success: false
            });
        }

        const updates = {};
        if (name !== undefined) updates.name = name;
        if (mobile !== undefined && mobile !== '') {
            const digitsOnly = mobile.replace(/\D/g, '');
            if (digitsOnly.length < 7 || digitsOnly.length > 15) {
                return res.status(400).json({
                    message: "Please provide a valid mobile number",
                    error: true,
                    success: false
                });
            }
            updates.mobile = Number(digitsOnly);
        }

        const updatedUser = await UserModel.findByIdAndUpdate(userId, updates, { new: true });

        return res.status(200).json({
            message: "Profile updated successfully",
            error: false,
            success: true,
            data: sanitizeUserDoc(updatedUser)
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Update failed",
            error: true,
            success: false
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const userId = req.userId;
        const { currentPassword, newPassword } = req.body || {};

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required",
                error: true,
                success: false
            });
        }

        if (!PASSWORD_REGEX.test(String(newPassword))) {
            return res.status(400).json({
                message: "New password must be at least 8 characters and include a letter and a number",
                error: true,
                success: false
            });
        }

        const user = await UserModel.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found", error: true, success: false });
        }

        const isValid = await bcrypt.compare(String(currentPassword), user.password);
        if (!isValid) {
            return res.status(401).json({
                message: "Current password is incorrect",
                error: true,
                success: false
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "New password must differ from current password",
                error: true,
                success: false
            });
        }

        user.password = await bcrypt.hash(String(newPassword), 12);
        user.refresh_token = "";
        await user.save();

        return res.status(200).json({
            message: "Password updated successfully",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Failed to update password",
            error: true,
            success: false
        });
    }
};

const updateUserPreferences = async (req, res) => {
    try {
        const userId = req.userId;
        const { darkMode, orderAlerts, promoEmails, twoFactorAlert } = req.body || {};

        const updates = {};
        if (typeof darkMode === "boolean") updates["preferences.darkMode"] = darkMode;
        if (typeof orderAlerts === "boolean") updates["preferences.orderAlerts"] = orderAlerts;
        if (typeof promoEmails === "boolean") updates["preferences.promoEmails"] = promoEmails;
        if (typeof twoFactorAlert === "boolean") updates["preferences.twoFactorAlert"] = twoFactorAlert;

        const updatedUser = await UserModel.findByIdAndUpdate(
            userId,
            { $set: updates },
            { new: true }
        );

        return res.status(200).json({
            message: "Preferences saved",
            error: false,
            success: true,
            data: sanitizeUserDoc(updatedUser)
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Failed to update preferences",
            error: true,
            success: false
        });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(200).json({
                message: "If an account exists for that email, an OTP has been sent",
                error: false,
                success: true
            });
        }

        const otp = generateotp();
        const otpExpiry = Date.now() + 10 * 60 * 1000;

        user.forgot_password_otp = String(otp);
        user.forgot_password_expiry = new Date(otpExpiry);
        await user.save();

        await sendEmail({
            to: email,
            subject: "Password Reset OTP",
            html: forgotPasswordTemplate({
                name: user.name,
                otp,
            }),
        });
        return res.status(200).json({
            message: "OTP sent to email",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Failed to send OTP",
            error: true,
            success: false
        });
    }
};

const verifyOTP = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const otp = String(req.body?.otp || '').trim();
        const user = await UserModel.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired OTP",
                error: true,
                success: false
            });
        }

        if (
            !user.forgot_password_otp ||
            !user.forgot_password_expiry ||
            user.forgot_password_otp !== otp ||
            user.forgot_password_expiry.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: "Invalid or expired OTP",
                error: true,
                success: false
            });
        }

        return res.status(200).json({
            message: "OTP verified",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "OTP verification failed",
            error: true,
            success: false
        });
    }
};

const resetPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const otp = String(req.body?.otp || '').trim();
        const newPassword = String(req.body?.newPassword || '');

        if (!PASSWORD_REGEX.test(newPassword)) {
            return res.status(400).json({
                message: "Password must be at least 8 characters and include a letter and a number",
                error: true,
                success: false
            });
        }

        const user = await UserModel.findOne({ email });
        if (
            !user ||
            !user.forgot_password_otp ||
            !user.forgot_password_expiry ||
            user.forgot_password_otp !== otp ||
            user.forgot_password_expiry.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: "Invalid or expired OTP",
                error: true,
                success: false
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        user.forgot_password_otp = null;
        user.forgot_password_expiry = null;
        user.refresh_token = "";
        await user.save();

        return res.status(200).json({
            message: "Password reset successfully",
            error: false,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Password reset failed",
            error: true,
            success: false
        });
    }
};

const userProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await UserModel.findById(userId).select(
            "-password -refresh_token -forgot_password_otp -forgot_password_expiry -paymentMethods.tokenHash"
        );
        if (!user) {
            return res.status(404).json({
                message: "User not found",
                error: true,
                success: false
            });
        }

        return res.status(200).json({
            message: "User profile fetched successfully",
            error: false,
            success: true,
            data: user
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message || "Failed to load profile",
            error: true,
            success: false
        });
    }
};

export {
    registerUser,
    verifyEmail,
    loginUser,
    refreshAccessToken,
    logoutUser,
    uploadAvatar,
    updateUserDetails,
    changePassword,
    updateUserPreferences,
    forgotPassword,
    resetPassword,
    verifyOTP,
    userProfile
};