const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middleware/auth");

// PROFILE
router.get("/me", auth, async (req, res) => {
  const result = await pool.query(
    "SELECT id, username, email, rating, wins, losses FROM users WHERE id=$1",
    [req.user.id]
  );
  res.json(result.rows[0]);
});

// SEARCH
router.get("/search", async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM users WHERE username ILIKE $1",
    [`%${req.query.q}%`]
  );
  res.json(result.rows);
});

// 1. SEND FRIEND REQUEST
router.post("/send-request/:id", auth, async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = parseInt(req.params.id);

    if (senderId === receiverId) return res.status(400).send("Cannot add yourself");

    // Check if a request or friendship already exists in either direction
    const existing = await pool.query(
      `SELECT * FROM friends WHERE (user_id=$1 AND friend_id=$2) OR (user_id=$2 AND friend_id=$1)`,
      [senderId, receiverId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).send("Request already sent or already friends");
    }

    // Insert as pending (only ONE row needed now!)
    await pool.query(
      "INSERT INTO friends (user_id, friend_id, status) VALUES ($1, $2, 'pending')",
      [senderId, receiverId]
    );

    res.send("Friend request sent!");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// 2. GET PENDING REQUESTS (People who added YOU)
router.get("/friend-requests", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT users.id, users.username 
       FROM friends
       JOIN users ON friends.user_id = users.id
       WHERE friends.friend_id = $1 AND friends.status = 'pending'`,
      [req.user.id] // You are the receiver (friend_id)
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error fetching requests.");
  }
});

// 3. ACCEPT FRIEND REQUEST
router.post("/accept-request/:id", auth, async (req, res) => {
  try {
    // Update the status to accepted where you are the receiver
    await pool.query(
      "UPDATE friends SET status = 'accepted' WHERE user_id = $1 AND friend_id = $2",
      [req.params.id, req.user.id] // params.id is the sender
    );
    res.send("Friend request accepted!");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// 4. GET ACCEPTED FRIENDS
router.get("/friends", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    // Find friends where status is accepted, checking both sides of the relationship
    const result = await pool.query(
      `SELECT users.id, users.username, users.email
       FROM friends
       JOIN users ON (users.id = friends.friend_id OR users.id = friends.user_id)
       WHERE (friends.user_id = $1 OR friends.friend_id = $1) 
       AND friends.status = 'accepted'
       AND users.id != $1`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// 5. REMOVE FRIEND / DECLINE REQUEST
router.delete("/remove-friend/:id", auth, async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM friends 
       WHERE (user_id = $1 AND friend_id = $2) 
       OR (user_id = $2 AND friend_id = $1)`,
      [req.user.id, req.params.id]
    );
    res.send("Friend removed");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

// UPDATE STATS (Game Service)
router.post("/update-stats", async (req, res) => {
  try {
    const { winnerId, loserId } = req.body;

    // 1. Update the totals (Your existing code)
    await pool.query("UPDATE users SET wins = wins + 1, rating = rating + 10 WHERE id = $1", [winnerId]);
    await pool.query("UPDATE users SET losses = losses + 1, rating = rating - 10 WHERE id = $1", [loserId]);

    // 2. LOG THE MATCH (New code!)
    await pool.query(
      "INSERT INTO matches (winner_id, loser_id) VALUES ($1, $2)",
      [winnerId, loserId]
    );

    res.send("Stats updated and match logged");
  } catch (err) {
    res.status(500).send("Server error");
  }
});

router.get("/match-history", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT m.id, m.played_at, 
              w.username as winner_name, l.username as loser_name,
              CASE WHEN m.winner_id = $1 THEN 'Victory' ELSE 'Defeat' END as result
       FROM matches m
       JOIN users w ON m.winner_id = w.id
       JOIN users l ON m.loser_id = l.id
       WHERE m.winner_id = $1 OR m.loser_id = $1
       ORDER BY m.played_at DESC LIMIT 5`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Server error");
  }
});

router.post("/heartbeat", auth, async (req, res) => {
  try {
    await pool.query(
      "UPDATE users SET last_seen = NOW() WHERE id = $1",
      [req.user.id]
    );
    res.sendStatus(200);
  } catch (err) {
    res.status(500).send("Heartbeat failed");
  }
});


module.exports = router;