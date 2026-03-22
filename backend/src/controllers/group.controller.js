import Group from "../models/Group.js";
import Contribution from "../models/Contribution.js";
import { generateTreasuryKeypair } from "../config/solana.js";

export async function createGroup(req, res) {
  try {
    const { name, contributionAmount } = req.body;

    if (!name || !contributionAmount) {
      return res.status(400).json({ error: "name and contributionAmount are required" });
    }

    // Generate devnet treasury wallet for the group
    const treasury = generateTreasuryKeypair();

    const group = await Group.create({
      name,
      contributionAmount,
      members: [req.user._id],
      rotationOrder: [req.user._id],
      treasuryWallet: treasury.publicKey,
      treasurySecret: treasury.secretKey,
      createdBy: req.user._id,
    });

    const populated = await Group.findById(group._id)
      .populate("members", "name email walletAddress")
      .populate("createdBy", "name email");

    res.status(201).json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getGroups(req, res) {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate("members", "name email walletAddress")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getAllGroups(req, res) {
  try {
    const groups = await Group.find()
      .populate("members", "name email walletAddress")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.json({ groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getGroupById(req, res) {
  try {
    const group = await Group.findById(req.params.id)
      .populate("members", "name email walletAddress")
      .populate("rotationOrder", "name email walletAddress")
      .populate("createdBy", "name email");

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    // Get contributions for current cycle
    const contributions = await Contribution.find({
      group: group._id,
      cycleNumber: group.currentCycle,
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    // Get all contributions history
    const history = await Contribution.find({ group: group._id })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ group, contributions, history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function joinGroup(req, res) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (group.status !== "pending") {
      return res.status(400).json({ error: "Cannot join an active or completed group" });
    }

    if (group.members.includes(req.user._id)) {
      return res.status(400).json({ error: "Already a member" });
    }

    group.members.push(req.user._id);
    group.rotationOrder.push(req.user._id);
    await group.save();

    const populated = await Group.findById(group._id)
      .populate("members", "name email walletAddress")
      .populate("createdBy", "name email");

    res.json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function startGroup(req, res) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (group.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Only the creator can start the group" });
    }

    if (group.status !== "pending") {
      return res.status(400).json({ error: "Group already started or completed" });
    }

    if (group.members.length < 2) {
      return res.status(400).json({ error: "Need at least 2 members to start" });
    }

    group.status = "active";
    group.currentCycle = 1;
    group.currentIndex = 0;
    await group.save();

    const populated = await Group.findById(group._id)
      .populate("members", "name email walletAddress")
      .populate("rotationOrder", "name email walletAddress")
      .populate("createdBy", "name email");

    res.json({ group: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
