import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { setServers } from "node:dns/promises";

import authRoutes from "./routes/auth.routes.js";
import groupRoutes from "./routes/group.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

const app = express();

// --------------- Middleware ---------------
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

// --------------- Routes ---------------
app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/payments", paymentRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// --------------- Error handler ---------------
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// --------------- Start ---------------
const PORT = process.env.PORT || 5000;
// Source - https://stackoverflow.com/a/79874273
// Posted by Vin
// Retrieved 2026-02-21, License - CC BY-SA 4.0
setServers(["1.1.1.1", "8.8.8.8"]);


mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  });

export default app;
