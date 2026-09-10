const { getCurrentUser, updateCurrentUser } = require("../services/userService");

function publicUser(user) {
    if (!user) return null;
    return {
        id: user.id, name: user.name, email: user.email, username: user.username,
        phoneNumber: user.phone_number, role: user.role,
        firstName: user.first_name || "", lastName: user.last_name || "",
        middleName: user.middle_name || "", employeeNumber: user.employee_number || null,
    };
}

async function getMe(req, res) {
    try {
        const user = await getCurrentUser(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User account was not found." });
        return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
        console.error("Get current user error:", error);
        return res.status(500).json({ success: false, message: "Unable to load your profile." });
    }
}

async function updateMe(req, res) {
    const { fullName, email, username, phoneNumber } = req.body || {};
    if (!fullName?.trim() || !email?.trim()) {
        return res.status(400).json({ success: false, message: "Full name and email are required." });
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
        return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    try {
        const user = await updateCurrentUser(req.user.id, { fullName, email, username, phoneNumber });
        return res.json({ success: true, message: "Profile updated successfully.", user: publicUser(user) });
    } catch (error) {
        console.error("Update current user error:", error);
        return res.status(error.status || 500).json({ success: false, message: error.status ? error.message : "Unable to update your profile." });
    }
}

module.exports = { getMe, updateMe };