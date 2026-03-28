const express = require("express");
const { body, param, query, validationResult } = require("express-validator");
const Note = require("../models/Note");
const { protect } = require("../middleware/auth");

const router = express.Router();

// All note routes require authentication
router.use(protect);

// ── Validation helpers ───────────────────────────────────────────────────────
const noteBodyRules = [
  body("title").optional().trim().isLength({ max: 200 }).withMessage("Title too long"),
  body("body").optional().isLength({ max: 50000 }).withMessage("Body too long"),
  body("pinned").optional().isBoolean().withMessage("pinned must be boolean"),
  body("color").optional({ nullable: true }).isString(),
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg });
  }
  next();
};

const validateId = [
  param("id").isMongoId().withMessage("Invalid note ID"),
  validate,
];

// ── GET /api/notes ───────────────────────────────────────────────────────────
// Returns all notes for the logged-in user
// Optional ?search=query  →  full-text search
// Optional ?pinned=true   →  only pinned notes
router.get("/", async (req, res, next) => {
  try {
    const { search, pinned } = req.query;

    const filter = { user: req.user._id };

    if (pinned === "true") filter.pinned = true;
    if (pinned === "false") filter.pinned = false;

    if (search && search.trim()) {
      // Use MongoDB text index for full-text search
      filter.$text = { $search: search.trim() };
    }

    const notes = await Note.find(filter)
      .sort({ pinned: -1, createdAt: -1 }) // pinned first, then newest
      .lean();

    res.json({ count: notes.length, notes });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/notes/:id ───────────────────────────────────────────────────────
router.get("/:id", validateId, async (req, res, next) => {
  try {
    const note = await Note.findOne({
      _id: req.params.id,
      user: req.user._id, // ownership check
    });

    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ note });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/notes ──────────────────────────────────────────────────────────
router.post("/", noteBodyRules, validate, async (req, res, next) => {
  try {
    const { title, body: noteBody, pinned, color } = req.body;

    if (!title?.trim() && !noteBody?.trim()) {
      return res.status(400).json({ message: "Note must have a title or body" });
    }

    const note = await Note.create({
      user: req.user._id,
      title: title || "",
      body: noteBody || "",
      pinned: pinned || false,
      color: color || null,
    });

    res.status(201).json({ note });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/notes/:id ───────────────────────────────────────────────────────
// Full update (title, body, pinned, color)
router.put("/:id", [...validateId, ...noteBodyRules], validate, async (req, res, next) => {
  try {
    const { title, body: noteBody, pinned, color } = req.body;

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      {
        $set: {
          ...(title   !== undefined && { title }),
          ...(noteBody!== undefined && { body: noteBody }),
          ...(pinned  !== undefined && { pinned }),
          ...(color   !== undefined && { color }),
        },
      },
      { new: true, runValidators: true }
    );

    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ note });
  } catch (err) {
    next(err);
  }
});

// ── PATCH /api/notes/:id/pin ─────────────────────────────────────────────────
// Toggle pin without sending the full note body
router.patch("/:id/pin", validateId, async (req, res, next) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
    if (!note) return res.status(404).json({ message: "Note not found" });

    note.pinned = !note.pinned;
    await note.save();

    res.json({ note, pinned: note.pinned });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/notes/:id ────────────────────────────────────────────────────
router.delete("/:id", validateId, async (req, res, next) => {
  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!note) return res.status(404).json({ message: "Note not found" });
    res.json({ message: "Note deleted", id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/notes ────────────────────────────────────────────────────────
// Delete ALL notes for the current user (bulk clear)
router.delete("/", async (req, res, next) => {
  try {
    const result = await Note.deleteMany({ user: req.user._id });
    res.json({ message: `Deleted ${result.deletedCount} notes` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
