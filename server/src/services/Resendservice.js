const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Escape values before placing them into HTML.
 * This prevents names/comments containing characters such as
 * <, >, &, or " from breaking the email HTML.
 */
function escapeHtml(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Send a complete student report card by email.
 *
 * The notification/release service supplies the actual result
 * data retrieved from PostgreSQL.
 */
async function sendResultReleasedEmail({
    guardianEmail,
    guardianName,
    studentName,
    admissionNumber,
    className,
    streamName,
    schoolName,
    academicYear,
    termLabel,
    examinationName,
    subjects = [],
    totalMarks,
    totalPossibleMarks,
    averagePercentage,
    overallGrade,
    classPosition,
    totalStudents,
}) {
    const fromAddress =
        process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

    const safeStudentName = escapeHtml(studentName);
    const safeGuardianName = escapeHtml(guardianName || "Guardian");
    const safeSchoolName = escapeHtml(schoolName);
    const safeAcademicYear = escapeHtml(academicYear);
    const safeTermLabel = escapeHtml(termLabel);
    const safeAdmissionNumber = escapeHtml(admissionNumber);
    const safeClassName = escapeHtml(className);
    const safeStreamName = escapeHtml(streamName);
    const safeExaminationName = escapeHtml(examinationName);

    const subject = `${studentName}'s ${termLabel} results - ${schoolName}`;

    const subjectRows = subjects
        .map((result) => {
            const subjectName = escapeHtml(result.subjectName);
            const examMarks = escapeHtml(result.examMarks);
            const totalPossible = escapeHtml(result.totalPossibleMarks);
            const percentage = escapeHtml(result.percentageScore);
            const grade = escapeHtml(result.gradeLetter);
            const gradePoint = escapeHtml(result.gradePoint);
            const teacherComment = escapeHtml(result.teacherComment);

            return `
                <tr>
                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        font-weight: 600;
                    ">
                        ${subjectName}
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        text-align: center;
                    ">
                        ${examMarks}
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        text-align: center;
                    ">
                        ${totalPossible}
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        text-align: center;
                    ">
                        ${percentage}%
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        text-align: center;
                        font-weight: 700;
                    ">
                        ${grade}
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                        text-align: center;
                    ">
                        ${gradePoint}
                    </td>

                    <td style="
                        padding: 10px;
                        border: 1px solid #d1d5db;
                    ">
                        ${teacherComment || "-"}
                    </td>
                </tr>
            `;
        })
        .join("");

    const positionText =
        classPosition && totalStudents
            ? `${escapeHtml(classPosition)} of ${escapeHtml(totalStudents)}`
            : classPosition
                ? escapeHtml(classPosition)
                : "-";

    const classDisplay = [
        safeClassName,
        safeStreamName ? `Stream ${safeStreamName}` : "",
    ]
        .filter(Boolean)
        .join(" - ");

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <title>${safeStudentName} Results</title>
</head>

<body style="
    margin: 0;
    padding: 0;
    background-color: #f3f4f6;
    font-family: Arial, Helvetica, sans-serif;
    color: #111827;
">

    <div style="
        max-width: 900px;
        margin: 30px auto;
        background-color: #ffffff;
        border-radius: 10px;
        overflow: hidden;
        border: 1px solid #e5e7eb;
    ">

        <!-- School Header -->
        <div style="
            background-color: #1e3a8a;
            color: #ffffff;
            padding: 28px;
            text-align: center;
        ">

            <h1 style="
                margin: 0;
                font-size: 26px;
            ">
                ${safeSchoolName}
            </h1>

            <p style="
                margin: 8px 0 0;
                font-size: 15px;
            ">
                Student Report Card
            </p>

            ${
                safeExaminationName
                    ? `
                    <p style="
                        margin: 5px 0 0;
                        font-size: 14px;
                    ">
                        ${safeExaminationName}
                    </p>
                    `
                    : ""
            }

        </div>

        <!-- Student Information -->
        <div style="padding: 25px;">

            <h2 style="
                margin-top: 0;
                color: #1e3a8a;
                font-size: 20px;
            ">
                Student Information
            </h2>

            <table style="
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 25px;
            ">

                <tr>
                    <td style="
                        padding: 8px 0;
                        width: 25%;
                        font-weight: bold;
                    ">
                        Student Name
                    </td>

                    <td style="padding: 8px 0;">
                        ${safeStudentName}
                    </td>

                    <td style="
                        padding: 8px 0;
                        width: 20%;
                        font-weight: bold;
                    ">
                        Admission No.
                    </td>

                    <td style="padding: 8px 0;">
                        ${safeAdmissionNumber || "-"}
                    </td>
                </tr>

                <tr>
                    <td style="
                        padding: 8px 0;
                        font-weight: bold;
                    ">
                        Class
                    </td>

                    <td style="padding: 8px 0;">
                        ${classDisplay || "-"}
                    </td>

                    <td style="
                        padding: 8px 0;
                        font-weight: bold;
                    ">
                        Academic Year
                    </td>

                    <td style="padding: 8px 0;">
                        ${safeAcademicYear || "-"}
                    </td>
                </tr>

                <tr>
                    <td style="
                        padding: 8px 0;
                        font-weight: bold;
                    ">
                        Term
                    </td>

                    <td style="padding: 8px 0;">
                        ${safeTermLabel || "-"}
                    </td>

                    <td style="
                        padding: 8px 0;
                        font-weight: bold;
                    ">
                        Position
                    </td>

                    <td style="padding: 8px 0;">
                        ${positionText}
                    </td>
                </tr>

            </table>

            <!-- Results Table -->
            <h2 style="
                color: #1e3a8a;
                font-size: 20px;
            ">
                Academic Results
            </h2>

            <div style="overflow-x: auto;">

                <table style="
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 13px;
                ">

                    <thead>
                        <tr style="background-color: #e5e7eb;">

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                                text-align: left;
                            ">
                                Subject
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                            ">
                                Marks
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                            ">
                                Out Of
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                            ">
                                %
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                            ">
                                Grade
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                            ">
                                GP
                            </th>

                            <th style="
                                padding: 10px;
                                border: 1px solid #d1d5db;
                                text-align: left;
                            ">
                                Teacher Comment
                            </th>

                        </tr>
                    </thead>

                    <tbody>

                        ${
                            subjectRows ||
                            `
                            <tr>
                                <td
                                    colspan="7"
                                    style="
                                        padding: 20px;
                                        text-align: center;
                                        border: 1px solid #d1d5db;
                                    "
                                >
                                    No subject results available.
                                </td>
                            </tr>
                            `
                        }

                    </tbody>

                </table>

            </div>

            <!-- Overall Results -->
            <h2 style="
                margin-top: 30px;
                color: #1e3a8a;
                font-size: 20px;
            ">
                Overall Performance
            </h2>

            <table style="
                width: 100%;
                border-collapse: collapse;
            ">

                <tr>
                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                        font-weight: bold;
                    ">
                        Total Marks
                    </td>

                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                    ">
                        ${escapeHtml(totalMarks)}
                        ${
                            totalPossibleMarks
                                ? ` / ${escapeHtml(totalPossibleMarks)}`
                                : ""
                        }
                    </td>
                </tr>

                <tr>
                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                        font-weight: bold;
                    ">
                        Average Percentage
                    </td>

                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                    ">
                        ${escapeHtml(averagePercentage)}%
                    </td>
                </tr>

                <tr>
                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                        font-weight: bold;
                    ">
                        Overall Grade
                    </td>

                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                        font-weight: bold;
                    ">
                        ${escapeHtml(overallGrade) || "-"}
                    </td>
                </tr>

                <tr>
                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                        font-weight: bold;
                    ">
                        Class Position
                    </td>

                    <td style="
                        padding: 12px;
                        border: 1px solid #d1d5db;
                    ">
                        ${positionText}
                    </td>
                </tr>

            </table>

        </div>

        <!-- Footer -->
        <div style="
            background-color: #f9fafb;
            border-top: 1px solid #e5e7eb;
            padding: 20px 25px;
        ">

            <p style="
                margin: 0 0 8px;
                font-weight: bold;
            ">
                Dear ${safeGuardianName},
            </p>

            <p style="
                margin: 0 0 10px;
                line-height: 1.6;
            ">
                ${safeStudentName}'s results have been approved and
                officially released by ${safeSchoolName}.
                The complete report card is included in this email.
            </p>

            <p style="
                margin: 0;
                color: #6b7280;
                font-size: 12px;
            ">
                This is an automatically generated result notification
                from ${safeSchoolName}.
            </p>

        </div>

    </div>

</body>
</html>
`;

    try {
        const result = await resend.emails.send({
            from: fromAddress,
            to: guardianEmail,
            subject,
            html,
        });

        return {
            success: true,
            id: result?.data?.id || null,
        };
    } catch (error) {
        console.error(
            `Failed to send result email to ${guardianEmail}:`,
            error
        );

        return {
            success: false,
            error: error.message || "Unknown error",
        };
    }
}

module.exports = {
    sendResultReleasedEmail,
};