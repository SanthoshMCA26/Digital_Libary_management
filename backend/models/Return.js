const mongoose = require("mongoose");

const returnSchema = new mongoose.Schema(
  {
    issueId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    id: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    memberId: {
      type: String,
      required: true,
      trim: true,
    },
    member: {
      type: String,
      required: true,
      trim: true,
    },
    memberType: {
      type: String,
      enum: ["student", "staff"],
      default: "student",
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    date: {
      type: String,
      required: true,
      trim: true,
    },
    returnDate: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Returned"],
      default: "Returned",
    },
    returnedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Return", returnSchema);
