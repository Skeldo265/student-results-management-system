async function getParentResource(user, resource) {
    return { role: "parent", resource, userId: user.id, schoolId: user.schoolId, items: [] };
}

module.exports = { getParentResource };