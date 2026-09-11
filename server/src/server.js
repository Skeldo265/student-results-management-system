const app = require("./app");
const pool = require("../config/database");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 5000;

const applySchema = async () => {
    const schemaDirectory = path.resolve(__dirname, "../../database/schema");
    const schemaFiles = fs.readdirSync(schemaDirectory).filter((file) => /^\d+_.*\.sql$/.test(file)).sort();

    for (const file of schemaFiles) {
        await pool.query(fs.readFileSync(path.join(schemaDirectory, file), "utf8"));
    }
};

const startServer = async () => {
    try {
        await applySchema();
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