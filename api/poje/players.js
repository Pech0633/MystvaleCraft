
const express = require("express");
const Database = require("better-sqlite3");

const router = express.Router();

const db = new Database(
    "C:\\Users\\Administrator\\Desktop\\webandserver\\server2\\plugins\\LiteEco\\database.db",
    {
        readonly: true,
        fileMustExist: true
    }
);

router.get("/", (req, res) => {
    try {
        const players = db.prepare(`
            SELECT
                id,
                username,
                hex(uuid) AS uuid,
                money
            FROM lite_eco_dollars
            ORDER BY money DESC
        `).all();

        res.json(players);
    } catch (error) {
        console.error("Database error:", error);

        res.status(500).json({
            error: "ไม่สามารถอ่าน database ได้"
        });
    }
});

module.exports = router;