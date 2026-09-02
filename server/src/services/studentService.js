async function getStudentResource(user, resource) {
    return { role: "student", resource, userId: user.id, schoolId: user.schoolId, items: [] };
}

module.exports = { getStudentResource };