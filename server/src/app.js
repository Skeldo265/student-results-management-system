const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");

const pool = require("../config/database");

const authRoutes = require("./routes/authRoutes");
const schoolRoutes = require("./routes/schoolRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const adminRoutes = require("./routes/adminRoutes");
const studentRoutes = require('./routes/studentRoutes');
const parentRoutes = require('./routes/parentRoutes');
const adminResultsRoutes = require("./routes/Adminresultsroutes");
   
const app = express();

/*
 * Security
 */
app.use(helmet());

const allowedOrigins = [
    "http://localhost:5173",
    "https://srms-m720.onrender.com",
];

app.use(
    cors({
        origin: function (origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error("Not allowed by CORS"));
            }
        },
        credentials: true,
    })
);

/*
 * Middleware
 */
app.use(compression());
app.use(morgan("dev"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/*
 * API Routes
 */
app.use("/api/auth", authRoutes);
app.use("/api/schools", schoolRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/admin", adminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/parent', parentRoutes);
app.use("/api/admin", adminResultsRoutes);

/*
 * Database health check
 */
app.get("/api/health/database", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT NOW() AS current_time"
        );

        return res.json({
            success: true,
            message: "Database connection is working",
            databaseTime: result.rows[0].current_time,
        });
    } catch (error) {
        console.error(
            "Database health check failed:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Database connection failed",
        });
    }
});

/*
 * 404 handler
 */
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

/*
 * Global error handler
 */
app.use((error, req, res, next) => {
    console.error("Unhandled server error:", error);

    return res.status(500).json({
        success: false,
        message: "Internal server error",
    });
});

module.exports = app;