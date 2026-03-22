import {
  connection,
  LAMPORTS_PER_SOL,
} from "../config/solana.js";

/**
 * Verify a Solana transaction on-chain.
 * Checks: sender, receiver, and amount.
 */
export async function verifyTransaction(signature, expectedSender, expectedReceiver, expectedAmountSOL) {
  try {
    const tx = await connection.getParsedTransaction(signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });

    if (!tx) return { verified: false, reason: "Transaction not found" };
    if (tx.meta?.err) return { verified: false, reason: "Transaction failed on-chain" };

    // Look for the transfer instruction
    const instructions = tx.transaction.message.instructions;
    for (const ix of instructions) {
      if (ix.program === "system" && ix.parsed?.type === "transfer") {
        const info = ix.parsed.info;
        const senderMatch = info.source === expectedSender;
        const receiverMatch = info.destination === expectedReceiver;
        const amountMatch = info.lamports >= expectedAmountSOL * LAMPORTS_PER_SOL;

        if (senderMatch && receiverMatch && amountMatch) {
          return {
            verified: true,
            sender: info.source,
            receiver: info.destination,
            amount: info.lamports / LAMPORTS_PER_SOL,
            slot: tx.slot,
          };
        }
      }
    }

    return { verified: false, reason: "No matching transfer instruction found" };
  } catch (err) {
    return { verified: false, reason: err.message };
  }
}

/**
 * Get SOL balance for a public key.
 */
export async function getBalance(publicKeyString) {
  try {
    const { PublicKey } = await import("@solana/web3.js");
    const pubkey = new PublicKey(publicKeyString);
    const lamports = await connection.getBalance(pubkey);
    return lamports / LAMPORTS_PER_SOL;
  } catch {
    return 0;
  }
}

export default { verifyTransaction, getBalance };
