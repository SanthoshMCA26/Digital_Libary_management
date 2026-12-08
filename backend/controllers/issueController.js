const Book = require("../models/Book");
const Member = require("../models/Member");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const { sendMail } = require("../config/mailer");
const { logActivity, getDueDate } = require("../utils/helpers");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

exports.listIssues = asyncHandler(async (req, res) => {
  const status = (req.query.status || "").trim();
  const bookId = (req.query.bookId || "").trim();
  const memberId = (req.query.memberId || "").trim();
  const search = (req.query.search || "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const filter = {};
  if (status === "Issued" || status === "Returned") filter.status = status;
  if (bookId) filter.id = bookId;
  if (memberId) filter.memberId = memberId;
  if (search) {
    const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { id: safeRegex },
      { name: safeRegex },
      { memberId: safeRegex },
      { member: safeRegex },
      { status: safeRegex },
    ];
  }

  const [total, issues] = await Promise.all([
    Issue.countDocuments(filter),
    Issue.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    issues,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.createIssue = asyncHandler(async (req, res) => {
  const { bookId, memberId, quantity, date } = req.body;

  const [catalogBook, borrower] = await Promise.all([
    Book.findOne({ id: bookId }),
    Member.findOne({ id: memberId }),
  ]);

  if (!catalogBook) {
    throw new AppError("Book ID not found. Add this book before issuing it.", 404);
  }
  if (!borrower) {
    throw new AppError("Borrower ID not found. Register this student or staff first.", 404);
  }

  const duplicate = await Issue.findOne({
    id: bookId,
    memberId,
    status: "Issued",
  });
  if (duplicate) {
    throw new AppError(
      "This borrower already has an active issue for this book. Return it before issuing it again.",
      409
    );
  }

  const updatedBook = await Book.findOneAndUpdate(
    { id: bookId, quantity: { $gte: quantity } },
    { $inc: { quantity: -quantity } },
    { new: true }
  );

  if (!updatedBook) {
    throw new AppError(
      `Only ${catalogBook.quantity} copy/copies of this book are available.`,
      400
    );
  }

  const issueId = `issue-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const dueDate = getDueDate(date);

  const issue = await Issue.create({
    issueId,
    id: catalogBook.id,
    name: catalogBook.name,
    memberId: borrower.id,
    member: borrower.name,
    memberType: borrower.personType || "student",
    quantity,
    date,
    dueDate,
    status: "Issued",
    issuedBy: req.user?._id || null,
  });

  await logActivity(
    "issue",
    `Issued ${quantity} copy/copies of "${catalogBook.name}" to ${borrower.name} (Borrower ID: ${borrower.id})`,
    req.user?._id
  );

  if (borrower.email) {
    sendMail({
      to: borrower.email,
      subject: `Book Issued: ${catalogBook.name}`,
      text: `Hello ${borrower.name}, ${quantity} copy/copies of "${catalogBook.name}" (ID: ${catalogBook.id}) have been issued on ${date}. Due date: ${dueDate}.`,
    }).catch((err) => console.warn("[Mailer] Issue email failed:", err.message));
  }

  res.status(201).json({
    success: true,
    message: "Book issued successfully!",
    issue,
    availableQuantity: updatedBook.quantity,
  });
});

exports.updateIssue = asyncHandler(async (req, res) => {
  const { issueId } = req.params;
  const { bookId, memberId, quantity, date } = req.body;

  const existingIssue = await Issue.findOne({ issueId });
  if (!existingIssue) {
    throw new AppError("Issue record not found.", 404);
  }
  if (existingIssue.status === "Returned") {
    throw new AppError(
      "This book has already been returned. Add a new issue after removing the old issue record.",
      400
    );
  }

  const [catalogBook, borrower] = await Promise.all([
    Book.findOne({ id: bookId }),
    Member.findOne({ id: memberId }),
  ]);
  if (!catalogBook) {
    throw new AppError("Book ID not found.", 404);
  }
  if (!borrower) {
    throw new AppError("Borrower ID not found.", 404);
  }

  const duplicate = await Issue.findOne({
    issueId: { $ne: issueId },
    id: bookId,
    memberId,
    status: "Issued",
  });
  if (duplicate) {
    throw new AppError(
      "This borrower already has an active issue for this book. Return it before issuing it again.",
      409
    );
  }

  if (existingIssue.id === bookId) {
    const delta = quantity - existingIssue.quantity;
    if (delta > 0) {
      const updated = await Book.findOneAndUpdate(
        { id: bookId, quantity: { $gte: delta } },
        { $inc: { quantity: -delta } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(
          `Only ${catalogBook.quantity + existingIssue.quantity} copy/copies of this book are available.`,
          400
        );
      }
    } else if (delta < 0) {
      await Book.updateOne({ id: bookId }, { $inc: { quantity: Math.abs(delta) } });
    }
  } else {
    const updatedNew = await Book.findOneAndUpdate(
      { id: bookId, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { new: true }
    );
    if (!updatedNew) {
      throw new AppError(
        `Only ${catalogBook.quantity} copy/copies of this book are available.`,
        400
      );
    }
    await Book.updateOne({ id: existingIssue.id }, { $inc: { quantity: existingIssue.quantity } });
  }

  existingIssue.id = catalogBook.id;
  existingIssue.name = catalogBook.name;
  existingIssue.memberId = borrower.id;
  existingIssue.member = borrower.name;
  existingIssue.memberType = borrower.personType || "student";
  existingIssue.quantity = quantity;
  existingIssue.date = date;
  existingIssue.dueDate = getDueDate(date);
  await existingIssue.save();

  await logActivity(
    "issue",
    `Updated issue for "${catalogBook.name}" to ${borrower.name} (Borrower ID: ${borrower.id})`,
    req.user?._id
  );

  res.status(200).json({
    success: true,
    message: "Issued book updated successfully!",
    issue: existingIssue,
  });
});

async function deleteIssuesByIds(issueIds, actorId) {
  const selected = await Issue.find({ issueId: { $in: issueIds } }).lean();
  if (selected.length === 0) {
    return 0;
  }

  for (const issue of selected) {
    if (issue.status !== "Returned") {
      await Book.updateOne({ id: issue.id }, { $inc: { quantity: issue.quantity } });
    }
    await logActivity(
      "issue-delete",
      `Issue record deleted for "${issue.name}" (Borrower ID: ${issue.memberId || "unknown"})`,
      actorId
    );
  }

  await Promise.all([
    Issue.deleteMany({ issueId: { $in: issueIds } }),
    Return.deleteMany({ issueId: { $in: issueIds } }),
  ]);

  return selected.length;
}

exports.deleteIssue = asyncHandler(async (req, res) => {
  const count = await deleteIssuesByIds([req.params.issueId], req.user?._id);
  if (!count) {
    throw new AppError("Issue record not found.", 404);
  }
  res.status(200).json({
    success: true,
    message: "Issue record deleted successfully!",
  });
});

exports.bulkDeleteIssues = asyncHandler(async (req, res) => {
  const count = await deleteIssuesByIds(req.body.ids, req.user?._id);
  if (!count) {
    throw new AppError("No matching issue records found.", 404);
  }
  res.status(200).json({
    success: true,
    message: `${count} issue record(s) deleted successfully.`,
    deletedCount: count,
  });
});
