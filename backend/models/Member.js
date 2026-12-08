const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{1,10}$/,
    },
    personType: {
      type: String,
      enum: ["student", "staff"],
      default: "student",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Member", memberSchema);
