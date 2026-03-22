import {
  Connection,
  clusterApiUrl,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import bs58 from "bs58";

const network = process.env.SOLANA_NETWORK || "devnet";
const connection = new Connection(clusterApiUrl(network), "confirmed");

/**
 * Generate a new treasury keypair (for demo / devnet).
 * In production, use a securely stored key.
 */
export function generateTreasuryKeypair() {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toBase58(),
    secretKey: bs58.encode(keypair.secretKey),
  };
}

/**
 * Load treasury keypair from base58-encoded secret.
 */
export function loadKeypairFromSecret(secretBase58) {
  const secret = bs58.decode(secretBase58);
  return Keypair.fromSecretKey(secret);
}

export { connection, LAMPORTS_PER_SOL, PublicKey, Transaction, SystemProgram, Keypair, sendAndConfirmTransaction };
export default connection;
