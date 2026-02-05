const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

const profileRoutes = require("./routes/profileRoutes");
const taskRoutes = require("./routes/taskRoutes");
const projectRoutes = require("./routes/projectRoutes");
const archiveRoutes = require("./routes/archiveRoutes");

const app = express();

/* ========================

/* =========================
   2️⃣ BODY PARSER
   ========================= */
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

/* =========================
   3️⃣ CORS MIDDLEWARE
   ========================= */
app.use(cors())

/* =========================
   4️⃣ ROUTES
   ========================= */
app.use("/", profileRoutes);
app.use("/", taskRoutes);
app.use("/", projectRoutes);
app.use("/", archiveRoutes);

/* =========================
   5️⃣ HEALTH CHECK
   ========================= */
app.get("/", (req, res) => {
    const options = {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hour12: true,
        timeZone: "Asia/Kolkata",
    };

    const timestamp = new Date().toLocaleString("en-GB", options);

    res.json({
        status: "Active",
        timestamp,
    });
});

module.exports = app;