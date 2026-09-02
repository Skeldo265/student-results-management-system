async function getTeacherResource(user, resource) {
    return {
        role: "teacher",
        resource,
        userId: user.id,
        schoolId: user.schoolId,
        items: [],
    };
}

module.exports = { getTeacherResource };