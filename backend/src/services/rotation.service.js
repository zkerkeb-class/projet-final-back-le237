import Group from "../models/Group.js";
import Contribution from "../models/Contribution.js";
import {
  connection,
  loadKeypairFromSecret,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
} from "../config/solana.js";

/**
 * Check if all members have paid for the current cycle.
 * If yes, trigger payout to the current recipient.
 */
export async function checkAndTriggerPayout(groupId) {
  const group = await Group.findById(groupId).populate("members rotationOrder");
  if (!group || group.status !== "active") return null;

  const contributions = await Contribution.find({
    group: groupId,
    cycleNumber: group.currentCycle,
    type: "contribution",
    paid: true,
  });

  // All members paid?
  if (contributions.length < group.members.length) {
    return { allPaid: false, paidCount: contributions.length, total: group.members.length };
  }

  // Determine recipient
  const recipientUser = group.rotationOrder[group.currentIndex];
  if (!recipientUser) return { error: "No recipient found at current rotation index" };

  // Attempt payout on Solana devnet
  let payoutTxHash = null;
  try {
    payoutTxHash = await executePayout(group, recipientUser.walletAddress);
  } catch (err) {
    console.error("Solana payout failed:", err.message);
    payoutTxHash = `SIMULATED_${Date.now()}`; // Fallback for demo
  }

  // Record payout contribution
  await Contribution.create({
    group: groupId,
    user: recipientUser._id,
    cycleNumber: group.currentCycle,
    amount: group.contributionAmount * group.members.length,
    paid: true,
    txHash: payoutTxHash,
    type: "payout",
  });

  // Advance rotation
  const nextIndex = (group.currentIndex + 1) % group.rotationOrder.length;
  const isCompleted = nextIndex === 0;

  group.currentIndex = nextIndex;
  group.currentCycle = isCompleted ? group.currentCycle : group.currentCycle + 1;
  group.status = isCompleted ? "completed" : "active";
  await group.save();

  return {
    allPaid: true,
    payout: {
      recipient: recipientUser.name,
      amount: group.contributionAmount * group.members.length,
      txHash: payoutTxHash,
      cycleCompleted: group.currentCycle,
      groupCompleted: isCompleted,
    },
  };
}

/**
 * Execute on-chain payout (Solana devnet).
 */
async function executePayout(group, recipientWalletAddress) {
  if (!group.treasurySecret || !recipientWalletAddress) {
    throw new Error("Missing treasury secret or recipient wallet");
  }

  const treasury = loadKeypairFromSecret(group.treasurySecret);
  const recipient = new PublicKey(recipientWalletAddress);
  const totalLamports = group.contributionAmount * group.members.length * LAMPORTS_PER_SOL;

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: treasury.publicKey,
      toPubkey: recipient,
      lamports: totalLamports,
    })
  );

  const signature = await sendAndConfirmTransaction(connection, transaction, [treasury]);
  return signature;
}

export default { checkAndTriggerPayout };
