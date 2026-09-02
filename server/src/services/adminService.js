async function getAdminResource(user, resource) {
    return { role: "admin", resource, userId: user.id, schoolId: user.schoolId, items: [] };
}

module.exports = { getAdminResource };