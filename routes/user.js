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

// ADD FRIEND
router.post("/add-friend/:id", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const friendId = parseInt(req.params.id);

    if (userId === friendId) {
      return res.status(400).send("Cannot add yourself");
    }

    // check BOTH directions
    const existing = await pool.query(
      `SELECT * FROM friends 
       WHERE (user_id=$1 AND friend_id=$2) 
       OR (user_id=$2 AND friend_id=$1)`,
      [userId, friendId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).send("Already friends");
    }

    // insert both sides
    await pool.query(
      "INSERT INTO friends (user_id, friend_id) VALUES ($1, $2)",
      [userId, friendId]
    );

    await pool.query(
      "INSERT INTO friends (user_id, friend_id) VALUES ($1, $2)",
      [friendId, userId]
    );

    res.send("Friend added");

  } catch (err) {
    console.log(err);
    res.status(500).send("Server error");
  }
});

// GET FRIENDS
router.get("/friends", auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT users.id, users.username, users.email
       FROM friends
       JOIN users ON friends.friend_id = users.id
       WHERE friends.user_id = $1`,
      [userId]
    );

    res.json(result.rows);

  } catch (err) {
    console.log(err);
    res.status(500).send("Server error");
  }
});

// UPDATE STATS (Game Service)
router.post("/update-stats", async (req, res) => {
  try {
    const { winnerId, loserId } = req.body;

    if (!winnerId || !loserId) {
      return res.status(400).send("Missing data");
    }

    if (winnerId === loserId) {
      return res.status(400).send("Invalid match");
    }

    await pool.query(
      "UPDATE users SET wins = wins + 1, rating = rating + 10 WHERE id = $1",
      [winnerId]
    );

    await pool.query(
      "UPDATE users SET losses = losses + 1, rating = rating - 10 WHERE id = $1",
      [loserId]
    );

    res.send("Updated");
  } catch (err) {
    console.log(err);
    res.status(500).send("Server error");
  }
});


module.exports = router;