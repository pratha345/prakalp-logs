const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

const profileRoutes = require("./routes/profileRoutes");
const taskRoutes = require("./routes/taskRoutes");
const projectRoutes = require("./routes/projectRoutes");
const archiveRoutes = require("./routes/archiveRoutes");

const app = express();

/* =========================
   1️⃣ PRE-FLIGHT HANDLER
   ========================= */
app.use((req, res, next) => {
  res.header(
    "Access-Control-Allow-Origin",
    "https://prakalp2.mydashboard.site"
  );
  res.header("Access-Control-Allow-Credentials", "true");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }

  next();
});

/* =========================
   2️⃣ BODY PARSER
   ========================= */
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

/* =========================
   3️⃣ CORS MIDDLEWARE
   ========================= */
app.use(
  cors({
    origin: [
      "https://prakalp2.mydashboard.site",
      "http://localhost:3000",
    ],
    credentials: true,
  })
);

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