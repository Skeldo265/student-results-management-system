const app = require("./app");
const pool = require("../config/database");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await pool.query("SELECT NOW()");

        console.log("PostgreSQL database connected");

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Unable to connect to PostgreSQL:", {
            code: error.code,
            message: error.message || "No error message returned",
            address: error.address,
            port: error.port,
        });
        process.exit(1);
    }
};

startServer();