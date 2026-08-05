const pool = require("./config/database");

pool.query("SELECT NOW()", (err, result) => {
    if (err) {
        console.log("Database connection failed:", err);
    } else {
        console.log("Database connected:", result.rows);
    }
});