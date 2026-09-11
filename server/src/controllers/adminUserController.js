const userService = require("../services/adminUserService");

async function listUsers(req, res) {
    try {
        const users = await userService.listUsers(req.user.schoolId);
        return res.json({ success: true, data: { users } });
    } catch (error) {
        console.error("List admin users error:", error);
        return res.status(500).json({ success: false, message: "Unable to load users." });
    }
}

async function getUser(req, res) {
    try {
        const user = await userService.getUser(req.user.schoolId, req.params.userId);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        return res.json({ success: true, data: { user } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Unable to load user details." });
    }
}

async function createUser(req, res) {
    try {
        const user = await userService.createUser({ ...req.body, schoolId: req.user.schoolId, createdByUserId: req.user.id });
        return res.status(201).json({ success: true, data: { user }, message: "User created successfully." });
    } catch (error) {
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        console.error("Create admin user error:", error);
        return res.status(500).json({ success: false, message: "Unable to create user." });
    }
}

async function updateUser(req, res) {
    try {
        const user = await userService.updateUser({ ...req.body, userId: req.params.userId, schoolId: req.user.schoolId, updatedByUserId: req.user.id });
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        return res.json({ success: true, data: { user }, message: "User updated successfully." });
    } catch (error) {
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        console.error("Update admin user error:", error);
        return res.status(500).json({ success: false, message: "Unable to update user." });
    }
}

async function updateUserStatus(req, res) {
    try {
        const user = await userService.updateUserStatus(req.user.schoolId, req.params.userId, req.body.status, req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        return res.json({ success: true, data: { user }, message: "User status updated." });
    } catch (error) {
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        return res.status(500).json({ success: false, message: "Unable to update user status." });
    }
}

async function resetPassword(req, res) {
    try {
        await userService.resetPassword(req.user.schoolId, req.params.userId, req.body.password, req.user.id);
        return res.json({ success: true, message: "Password reset successfully." });
    } catch (error) {
        if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
        return res.status(500).json({ success: false, message: "Unable to reset password." });
    }
}

module.exports = { listUsers, getUser, createUser, updateUser, updateUserStatus, resetPassword };