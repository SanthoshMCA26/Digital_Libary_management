const Member = require("../models/Member");
const Issue = require("../models/Issue");
const { logActivity } = require("../utils/helpers");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

async function generateUniqueMemberId() {
  const existing = await Member.find({}, { id: 1 }).lean();
  const existingSet = new Set(existing.map((m) => String(m.id)));

  for (let attempt = 0; attempt < 150; attempt += 1) {
    const suffix = String(Math.floor(Math.random() * 100)).padStart(2, "0");
    const candidate = `26RVS${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  for (let num = 100; num < 1000; num += 1) {
    const candidate = `26RVS${num}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return null;
}

exports.listMembers = asyncHandler(async (req, res) => {
  const personType = (req.query.personType || "").trim();
  const search = (req.query.search || "").trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

  const filter = {};
  if (personType === "student" || personType === "staff") {
    filter.personType = personType;
  }
  if (search) {
    const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { id: safeRegex },
      { name: safeRegex },
      { email: safeRegex },
      { phone: safeRegex },
    ];
  }

  const [total, members] = await Promise.all([
    Member.countDocuments(filter),
    Member.find(filter)
      .sort({ createdAt: 1, id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    members,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.getMemberById = asyncHandler(async (req, res) => {
  const member = await Member.findOne({ id: req.params.id }).lean();
  if (!member) {
    throw new AppError("No student or staff found with this ID.", 404);
  }

  const activeIssues = await Issue.find({
    memberId: member.id,
    status: "Issued",
  })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    member,
    activeIssues,
  });
});

exports.createMember = asyncHandler(async (req, res) => {
  const { name, email, phone, personType } = req.body;
  const label = personType === "staff" ? "Staff" : "Student";

  const memberId = await generateUniqueMemberId();
  if (!memberId) {
    throw new AppError(`Could not generate a unique ${label} ID.`, 500);
  }

  const member = await Member.create({
    id: memberId,
    name,
    email,
    phone,
    personType,
  });

  await logActivity(
    personType === "staff" ? "staff-add" : "member-add",
    `Added ${label.toLowerCase()} ${member.name} (ID: ${member.id})`,
    req.user?._id
  );

  res.status(201).json({
    success: true,
    message: `${label} added successfully!`,
    member,
  });
});

exports.updateMember = asyncHandler(async (req, res) => {
  const { name, email, phone, personType } = req.body;
  const member = await Member.findOne({ id: req.params.id });
  if (!member) {
    const label = personType === "staff" ? "Staff" : "Student";
    throw new AppError(`${label} not found.`, 404);
  }

  member.name = name;
  member.email = email;
  member.phone = phone;
  member.personType = personType;
  await member.save();

  const label = personType === "staff" ? "Staff" : "Student";
  res.status(200).json({
    success: true,
    message: `${label} updated successfully!`,
    member,
  });
});

exports.deleteMember = asyncHandler(async (req, res) => {
  const member = await Member.findOneAndDelete({ id: req.params.id });
  if (!member) {
    throw new AppError("Borrower not found.", 404);
  }

  const label = member.personType === "staff" ? "staff" : "student";
  await logActivity(
    member.personType === "staff" ? "staff-delete" : "member-delete",
    `Deleted ${label} ${member.name} (ID: ${member.id})`,
    req.user?._id
  );

  res.status(200).json({
    success: true,
    message: `${member.personType === "staff" ? "Staff" : "Student"} deleted successfully!`,
  });
});

exports.bulkDeleteMembers = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const membersToDelete = await Member.find({ id: { $in: ids } }).lean();
  if (membersToDelete.length === 0) {
    throw new AppError("No matching borrowers found to delete.", 404);
  }

  const foundIds = membersToDelete.map((m) => m.id);
  await Member.deleteMany({ id: { $in: foundIds } });

  const isStaff = membersToDelete[0].personType === "staff";
  await logActivity(
    isStaff ? "staff-delete" : "member-delete",
    `Deleted selected ${isStaff ? "staff" : "students"}: ${membersToDelete
      .map((m) => `${m.name} (ID: ${m.id})`)
      .join(", ")}`,
    req.user?._id
  );

  res.status(200).json({
    success: true,
    message: `Selected ${isStaff ? "staff" : "student(s)"} deleted successfully!`,
    deletedCount: membersToDelete.length,
  });
});
