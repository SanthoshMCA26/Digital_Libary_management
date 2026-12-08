const Book = require("../models/Book");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const Member = require("../models/Member");
const { sendMail } = require("../config/mailer");
const { logActivity, getTodayIsoDate } = require("../utils/helpers");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

exports.listReturns = asyncHandler(async (req, res) => {
  const search = (req.query.search || "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const filter = {};
  if (search) {
    const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { id: safeRegex },
      { name: safeRegex },
      { memberId: safeRegex },
      { member: safeRegex },
    ];
  }

  const [total, returns] = await Promise.all([
    Return.countDocuments(filter),
    Return.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    returns,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.createReturn = asyncHandler(async (req, res) => {
  const { issueId } = req.body;

  const issue = await Issue.findOne({ issueId });
  if (!issue) {
    throw new AppError("This issue record was not found.", 404);
  }
  if (issue.status === "Returned") {
    throw new AppError("This book has already been returned.", 409);
  }

  const existingReturn = await Return.findOne({ issueId });
  if (existingReturn) {
    throw new AppError("This book has already been returned.", 409);
  }

  const catalogBook = await Book.findOne({ id: issue.id });
  if (!catalogBook) {
    throw new AppError(
      "This book is missing from the catalog, so its stock cannot be updated.",
      404
    );
  }

  const returnDate = getTodayIsoDate();
  const returnRecord = await Return.create({
    issueId: issue.issueId,
    id: issue.id,
    name: issue.name,
    memberId: issue.memberId,
    member: issue.member,
    memberType: issue.memberType,
    quantity: issue.quantity,
    date: issue.date,
    returnDate,
    status: "Returned",
    returnedBy: req.user?._id || null,
  });

  issue.status = "Returned";
  await Promise.all([
    issue.save(),
    Book.updateOne({ id: issue.id }, { $inc: { quantity: issue.quantity } }),
  ]);

  await logActivity(
    "return",
    `Book returned: "${returnRecord.name}" by ${returnRecord.member}`,
    req.user?._id
  );

  const borrower = await Member.findOne({ id: issue.memberId }).lean();
  if (borrower?.email) {
    sendMail({
      to: borrower.email,
      subject: `Book Returned: ${returnRecord.name}`,
      text: `Hello ${borrower.name}, thank you for returning ${returnRecord.quantity} copy/copies of "${returnRecord.name}" on ${returnDate}.`,
    }).catch((err) => console.warn("[Mailer] Return email failed:", err.message));
  }

  res.status(201).json({
    success: true,
    message: "Book returned successfully!",
    returnRecord,
  });
});

exports.deleteReturn = asyncHandler(async (req, res) => {
  const record = await Return.findByIdAndDelete(req.params.id);
  if (!record) {
    throw new AppError("Return record not found.", 404);
  }

  await logActivity(
    "return-delete",
    `Return record deleted for "${record.name}" (Borrower ID: ${record.memberId || "unknown"})`,
    req.user?._id
  );

  res.status(200).json({
    success: true,
    message: "Return record deleted successfully!",
  });
});

exports.bulkDeleteReturns = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const records = await Return.find({ _id: { $in: ids } }).lean();
  if (records.length === 0) {
    throw new AppError("No matching return records found.", 404);
  }

  await Return.deleteMany({ _id: { $in: records.map((r) => r._id) } });
  for (const record of records) {
    await logActivity(
      "return-delete",
      `Return record deleted for "${record.name}" (Borrower ID: ${record.memberId || "unknown"})`,
      req.user?._id
    );
  }

  res.status(200).json({
    success: true,
    message: `${records.length} return record(s) deleted successfully.`,
    deletedCount: records.length,
  });
});
