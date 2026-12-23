const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const requiredEnv = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"];
const missingEnv = requiredEnv.filter(name => !process.env[name]);

if (missingEnv.length > 0) {
    console.error(`Missing required database environment variables: ${missingEnv.join(", ")}`);
    process.exit(1);
}

async function seedDatabase() {
    const sqlPath = path.join(__dirname, "database_setup.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    let connection;

    try {
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            multipleStatements: true
        });

        await connection.query(sql);
        console.log(`Database seeded successfully from ${path.basename(sqlPath)}.`);
    } finally {
        if (connection) await connection.end();
    }
}

seedDatabase().catch(error => {
    console.error("Database seeding failed:", error.message);
    process.exitCode = 1;
});