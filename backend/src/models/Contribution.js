import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    cycleNumber: { type: Number, required: true },
    amount: { type: Number, required: true },
    paid: { type: Boolean, default: false },
    txHash: { type: String, default: null },
    type: {
      type: String,
      enum: ["contribution", "payout"],
      default: "contribution",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Contribution", contributionSchema);
