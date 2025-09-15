import bcrypt from "bcrypt";
import User from "../models/user.js";
import speakeasy from "speakeasy";
import qrCode from "qrcode";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
    try {
        const { username, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser_Acc = new User({
            username,
            password: hashedPassword,
            isActive: false,
            isMfaActive: false,
        });

        await newUser_Acc.save();

        return res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Error registering user", message: error.message });
    }
};

export const login = (req, res) => {
    if (!req.user) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    res.status(200).json({
        message: "User logged in successfully",
        username: req.user.username,
        isMfaActive: req.user.isMfaActive,
    });
};

export const authStatus = (req, res) => {
    if (req.user) {
        return res.status(200).json({
            message: "User is logged in",
            username: req.user.username,
            isMfaActive: req.user.isMfaActive,
        });
    } else {
        return res.status(401).json({ message: "User is unauthenticated" });
    }
};

export const logout = (req, res) => {
    if (!req.user) {
        return res.status(401).json({ message: "User is unauthenticated" });
    }

    req.logout(err => {
        if (err) return res.status(500).json({ message: "Error during logout", error: err.message });
        res.status(200).json({ message: "User logged out successfully" });
    });
};

export const setup2FA = async (req, res) => {
    try {
        const user = req.user;

        const secret = speakeasy.generateSecret();

        user.twoFactorSecret = secret.base32;
        user.isMfaActive = true;
        await user.save();

        const otpAuthUrl = speakeasy.otpauthURL({
            secret: secret.base32,
            label: user.username,
            issuer: "www.nitinsaxena.com",
            encoding: "base32",
        });

        const qrCodeImageUrl = await qrCode.toDataURL(otpAuthUrl);

        res.status(201).json({
            secret: secret.base32,
            qrCode: qrCodeImageUrl
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error generating 2FA setup", error: error.message });
    }
};

export const verify2FA = (req, res) => {
    const { token } = req.body;
    const user = req.user;

    if (!user || !user.twoFactorSecret) {
        return res.status(400).json({ message: "2FA not set up for this user" });
    }

    const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token
    });

    if (verified) {
        return res.status(200).json({ message: "2FA verified successfully" });
    } else {
        return res.status(401).json({ message: "Invalid 2FA token" });
    }
};

export const reset2FA = async (req, res) => {
    try {
        const user = req.user;

        user.twoFactorSecret = null;
        user.isMfaActive = false;

        await user.save();

        res.status(200).json({ message: "2FA reset successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error resetting 2FA", error: error.message });
    }
};
