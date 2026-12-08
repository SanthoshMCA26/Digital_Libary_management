const Contact = require("../models/Contact");
const env = require("../config/env");
const { sendMail } = require("../config/mailer");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

exports.submitContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  const contact = await Contact.create({
    name,
    email,
    subject,
    message,
  });

  await sendMail({
    to: env.smtp.adminEmail,
    replyTo: email,
    subject: `[Digital Library Contact] ${subject}`,
    text: `New message from ${name} (${email}):\n\n${message}`,
  }).catch((err) => console.warn("[Mailer] Contact notification failed:", err.message));

  res.status(201).json({
    success: true,
    message: "Your message has been sent and saved!",
    contact,
  });
});

exports.listContacts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const status = (req.query.status || "").trim();

  const filter = {};
  if (status === "new" || status === "read") {
    filter.status = status;
  }

  const [total, contacts] = await Promise.all([
    Contact.countDocuments(filter),
    Contact.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    contacts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

exports.markContactRead = asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndUpdate(
    req.params.id,
    { status: "read" },
    { new: true }
  );
  if (!contact) {
    throw new AppError("Contact message not found.", 404);
  }
  res.status(200).json({ success: true, contact });
});

exports.deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndDelete(req.params.id);
  if (!contact) {
    throw new AppError("Contact message not found.", 404);
  }
  res.status(200).json({ success: true, message: "Contact message deleted." });
});
