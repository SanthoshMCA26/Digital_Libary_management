const fs = require("fs");
const path = require("path");
const Book = require("../models/Book");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const { logActivity } = require("../utils/helpers");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { uploadDir } = require("../middleware/upload");

function removeCoverFile(coverImage) {
  if (!coverImage || !coverImage.startsWith("/uploads/")) return;
  const filePath = path.join(uploadDir, path.basename(coverImage));
  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
}

exports.listBooks = asyncHandler(async (req, res) => {
  const search = (req.query.search || "").trim();
  const category = (req.query.category || "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const filter = {};
  if (category) {
    filter.Category = new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  }
  if (search) {
    const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { id: safeRegex },
      { name: safeRegex },
      { author: safeRegex },
      { Category: safeRegex },
      { url: safeRegex },
    ];
  }

  const [total, books] = await Promise.all([
    Book.countDocuments(filter),
    Book.find(filter)
      .sort({ createdAt: 1, id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    books,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findOne({ id: req.params.id }).lean();
  if (!book) {
    throw new AppError("Book not found.", 404);
  }
  res.status(200).json({ success: true, book });
});

exports.createBook = asyncHandler(async (req, res) => {
  const { id, name, author, Category, year, quantity, url } = req.body;

  const existing = await Book.findOne({ id });
  if (existing) {
    if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
    throw new AppError(
      "This Book ID already exists. Use a unique ID, or click Edit on that book to change it.",
      409
    );
  }

  const coverImage = req.file ? `/uploads/${req.file.filename}` : "";
  const book = await Book.create({
    id,
    name,
    author,
    Category,
    year,
    quantity,
    url: url || "",
    coverImage,
  });

  await logActivity("book-add", `Book added: "${book.name}" by ${book.author}`, req.user?._id);

  res.status(201).json({
    success: true,
    message: "Book added successfully!",
    book,
  });
});

exports.updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({ id: req.params.id });
  if (!book) {
    if (req.file) removeCoverFile(`/uploads/${req.file.filename}`);
    throw new AppError("Book not found.", 404);
  }

  const { name, author, Category, year, quantity, url } = req.body;
  book.name = name;
  book.author = author;
  book.Category = Category;
  book.year = year;
  book.quantity = quantity;
  book.url = url || "";

  if (req.file) {
    removeCoverFile(book.coverImage);
    book.coverImage = `/uploads/${req.file.filename}`;
  }

  await book.save();
  await logActivity("book-update", `Book updated: "${book.name}"`, req.user?._id);

  res.status(200).json({
    success: true,
    message: "Book updated successfully!",
    book,
  });
});

exports.deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findOneAndDelete({ id: req.params.id });
  if (!book) {
    throw new AppError("Book not found.", 404);
  }

  removeCoverFile(book.coverImage);
  await Promise.all([
    Issue.deleteMany({ id: book.id }),
    Return.deleteMany({ id: book.id }),
  ]);

  await logActivity("book-delete", `Book deleted: "${book.name}"`, req.user?._id);

  res.status(200).json({
    success: true,
    message: "Book deleted successfully!",
  });
});

exports.bulkDeleteBooks = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const booksToDelete = await Book.find({ id: { $in: ids } }).lean();
  if (booksToDelete.length === 0) {
    throw new AppError("No matching books found to delete.", 404);
  }

  const foundIds = booksToDelete.map((b) => b.id);
  booksToDelete.forEach((b) => removeCoverFile(b.coverImage));

  await Promise.all([
    Book.deleteMany({ id: { $in: foundIds } }),
    Issue.deleteMany({ id: { $in: foundIds } }),
    Return.deleteMany({ id: { $in: foundIds } }),
  ]);

  await logActivity(
    "book-delete-selected",
    `Deleted selected books: ${booksToDelete.map((b) => `"${b.name}"`).join(", ")}`,
    req.user?._id
  );

  res.status(200).json({
    success: true,
    message: `${booksToDelete.length} selected book(s) deleted successfully.`,
    deletedCount: booksToDelete.length,
  });
});
