import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    contributionAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "SOL" },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    rotationOrder: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    currentIndex: { type: Number, default: 0 },
    currentCycle: { type: Number, default: 1 },
    treasuryWallet: { type: String, default: null },
    treasurySecret: { type: String, default: null }, // devnet only — NEVER do this in prod
    status: {
      type: String,
      enum: ["pending", "active", "completed"],
      default: "pending",
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Group", groupSchema);
