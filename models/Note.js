const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
      default: "",
    },
    body: {
      type: String,
      maxlength: [50000, "Note body cannot exceed 50,000 characters"],
      default: "",
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: null, // optional tint stored from frontend
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// Compound index: fast queries per user, newest first
noteSchema.index({ user: 1, createdAt: -1 });
noteSchema.index({ user: 1, pinned: -1, createdAt: -1 });

// Text index for search
noteSchema.index({ title: "text", body: "text" });

module.exports = mongoose.model("Note", noteSchema);
