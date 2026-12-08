const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^\d{5}$/,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    author: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    Category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    year: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}$/,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      max: 999,
    },
    url: {
      type: String,
      trim: true,
      default: "",
    },
    coverImage: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

bookSchema.index({ name: "text", author: "text", Category: "text", id: "text" });

module.exports = mongoose.model("Book", bookSchema);
