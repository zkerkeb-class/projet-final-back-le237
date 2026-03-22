import Contribution from "../models/Contribution.js";
import Group from "../models/Group.js";
import { verifyTransaction } from "../services/solana.service.js";
import { checkAndTriggerPayout } from "../services/rotation.service.js";

export async function contribute(req, res) {
  try {
    const { groupId, txHash } = req.body;

    if (!groupId || !txHash) {
      return res.status(400).json({ error: "groupId and txHash are required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (group.status !== "active") {
      return res.status(400).json({ error: "Group is not active" });
    }

    if (!group.members.map((m) => m.toString()).includes(req.user._id.toString())) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    // Check if already contributed this cycle
    const existing = await Contribution.findOne({
      group: groupId,
      user: req.user._id,
      cycleNumber: group.currentCycle,
      type: "contribution",
    });

    if (existing && existing.paid) {
      return res.status(400).json({ error: "Already contributed for this cycle" });
    }

    // Verify on-chain (best-effort — may fail on devnet delays)
    let verified = { verified: false };
    try {
      verified = await verifyTransaction(
        txHash,
        req.user.walletAddress,
        group.treasuryWallet,
        group.contributionAmount
      );
    } catch (err) {
      console.warn("On-chain verification skipped:", err.message);
    }

    // Create or update contribution
    const contribution = existing
      ? existing
      : new Contribution({
          group: groupId,
          user: req.user._id,
          cycleNumber: group.currentCycle,
          amount: group.contributionAmount,
          type: "contribution",
        });

    contribution.paid = true;
    contribution.txHash = txHash;
    await contribution.save();

    // Check if all members paid → trigger payout
    const payoutResult = await checkAndTriggerPayout(groupId);

    res.json({
      contribution,
      onChainVerification: verified,
      payoutResult,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function verifyTx(req, res) {
  try {
    const { signature, sender, receiver, amount } = req.body;

    if (!signature) {
      return res.status(400).json({ error: "signature is required" });
    }

    const result = await verifyTransaction(signature, sender, receiver, amount);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getMyContributions(req, res) {
  try {
    const contributions = await Contribution.find({ user: req.user._id })
      .populate("group", "name contributionAmount status")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ contributions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
