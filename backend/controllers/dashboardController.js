const Book = require("../models/Book");
const Member = require("../models/Member");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const Activity = require("../models/Activity");
const { asyncHandler } = require("../middleware/errorHandler");

exports.getDashboard = asyncHandler(async (req, res) => {
  const [books, totalMembers, studentCount, issuedCount, currentIssued, returnedCount, recentActivities] =
    await Promise.all([
      Book.find({}, { quantity: 1 }).lean(),
      Member.countDocuments({}),
      Member.countDocuments({ personType: "student" }),
      Issue.countDocuments({}),
      Issue.countDocuments({ status: "Issued" }),
      Return.countDocuments({}),
      Activity.find({}).sort({ time: -1 }).limit(6).lean(),
    ]);

  const totalBooks = books.length;
  const availableCopies = books.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0);

  res.status(200).json({
    success: true,
    stats: {
      totalBooks,
      availableCopies,
      currentlyIssued: currentIssued,
      totalMembers,
      studentCount,
      issuedCount,
      returnedCount,
    },
    recentActivities,
  });
});
