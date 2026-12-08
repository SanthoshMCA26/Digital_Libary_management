const Book = require("../models/Book");
const Member = require("../models/Member");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const Activity = require("../models/Activity");
const { asyncHandler } = require("../middleware/errorHandler");

exports.getReports = asyncHandler(async (req, res) => {
  const search = (req.query.search || "").trim().toLowerCase();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const includeExport = req.query.export === "true";

  const [books, members, issued, returned, activities] = await Promise.all([
    Book.find({}).lean(),
    Member.find({}).lean(),
    Issue.find({}).sort({ createdAt: -1 }).lean(),
    Return.find({}).sort({ createdAt: -1 }).lean(),
    includeExport ? Activity.find({}).sort({ time: -1 }).limit(200).lean() : Promise.resolve([]),
  ]);

  const returnedIssueIds = new Set(returned.map((r) => String(r.issueId)));
  const allRows = issued.map((issue) => ({
    id: issue.id,
    name: issue.name,
    memberId: issue.memberId,
    member: issue.member,
    date: issue.date,
    status: returnedIssueIds.has(String(issue.issueId)) ? "Returned" : issue.status || "Issued",
  }));

  const filteredRows = search
    ? allRows.filter((row) =>
        [row.id, row.name, row.memberId, row.member, row.date, row.status].some((v) =>
          String(v || "")
            .toLowerCase()
            .includes(search)
        )
      )
    : allRows;

  const total = filteredRows.length;
  const start = (page - 1) * limit;
  const rows = filteredRows.slice(start, start + limit);

  const summary = {
    totalBooks: books.length,
    totalMembers: members.length,
    booksIssued: issued.filter((i) => i.status !== "Returned" && !returnedIssueIds.has(String(i.issueId))).length,
    booksReturned: returned.length,
  };

  const payload = {
    success: true,
    summary,
    rows,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };

  if (includeExport) {
    payload.exportData = {
      books,
      members,
      issues: issued,
      returns: returned,
      activities,
    };
  }

  res.status(200).json(payload);
});
