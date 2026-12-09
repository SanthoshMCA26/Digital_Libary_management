require('dns').setServers(['8.8.8.8', '1.1.1.1']);   // <- add this first
const connectDB = require("../config/db");
const User = require("../models/User");
const Book = require("../models/Book");
const Member = require("../models/Member");
const Issue = require("../models/Issue");
const Return = require("../models/Return");
const Activity = require("../models/Activity");
const Contact = require("../models/Contact");
const { getDueDate, getTodayIsoDate } = require("../utils/helpers");

async function seedDatabase() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const memberEmail = process.env.SEED_MEMBER_EMAIL;
  const memberPassword = process.env.SEED_MEMBER_PASSWORD;
  const requiredCredentials = {
    SEED_ADMIN_EMAIL: adminEmail,
    SEED_ADMIN_PASSWORD: adminPassword,
    SEED_MEMBER_EMAIL: memberEmail,
    SEED_MEMBER_PASSWORD: memberPassword,
  };
  const missingCredentials = Object.keys(requiredCredentials).filter(
    (name) => !requiredCredentials[name]
  );
  if (missingCredentials.length) {
    throw new Error(`Missing required seed settings: ${missingCredentials.join(", ")}`);
  }

  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Book.deleteMany({}),
    Member.deleteMany({}),
    Issue.deleteMany({}),
    Return.deleteMany({}),
    Activity.deleteMany({}),
    Contact.deleteMany({}),
  ]);

  const [adminUser] = await User.create([
    {
      firstName: process.env.SEED_ADMIN_FIRST_NAME || "Library",
      lastName: process.env.SEED_ADMIN_LAST_NAME || "Admin",
      email: adminEmail,
      password: adminPassword,
      mobile: process.env.SEED_ADMIN_MOBILE || "0000000000",
      gender: "Male",
      role: "admin",
    },
    {
      firstName: "Aarav",
      lastName: "Kumar",
      email: memberEmail,
      password: memberPassword,
      mobile: "9123456780",
      gender: "Male",
      role: "member",
    },
  ]);

  await Book.insertMany([
    {
      id: "10001",
      name: "Clean Code",
      author: "Robert Martin",
      Category: "Software Engineering",
      year: "2008",
      quantity: 7,
      url: "https://example.com/books/clean-code",
    },
    {
      id: "10002",
      name: "Operating System Concepts",
      author: "Abraham Silberschatz",
      Category: "Computer Science",
      year: "2018",
      quantity: 5,
      url: "https://example.com/books/os-concepts",
    },
    {
      id: "10003",
      name: "Database System Concepts",
      author: "Henry Korth",
      Category: "Databases",
      year: "2019",
      quantity: 6,
      url: "https://example.com/books/db-concepts",
    },
    {
      id: "10004",
      name: "Computer Networks",
      author: "Andrew Tanenbaum",
      Category: "Networking",
      year: "2021",
      quantity: 4,
      url: "",
    },
  ]);

  await Member.insertMany([
    {
      id: "26RVS01",
      name: "Aarav Kumar",
      email: "aarav.kumar@rvs.edu",
      phone: "9876501234",
      personType: "student",
    },
    {
      id: "26RVS02",
      name: "Divya Sharma",
      email: "divya.sharma@rvs.edu",
      phone: "9876505678",
      personType: "student",
    },
    {
      id: "26RVS03",
      name: "Prof Rajesh",
      email: "rajesh.staff@rvs.edu",
      phone: "9876509988",
      personType: "staff",
    },
  ]);

  const issueDate = getTodayIsoDate();
  const dueDate = getDueDate(issueDate);

  await Issue.insertMany([
    {
      issueId: "issue-seed-10001",
      id: "10001",
      name: "Clean Code",
      memberId: "26RVS01",
      member: "Aarav Kumar",
      memberType: "student",
      quantity: 1,
      date: issueDate,
      dueDate,
      status: "Issued",
      issuedBy: adminUser._id,
    },
    {
      issueId: "issue-seed-10002",
      id: "10002",
      name: "Operating System Concepts",
      memberId: "26RVS03",
      member: "Prof Rajesh",
      memberType: "staff",
      quantity: 1,
      date: issueDate,
      dueDate,
      status: "Returned",
      issuedBy: adminUser._id,
    },
  ]);

  await Return.create({
    issueId: "issue-seed-10002",
    id: "10002",
    name: "Operating System Concepts",
    memberId: "26RVS03",
    member: "Prof Rajesh",
    memberType: "staff",
    quantity: 1,
    date: issueDate,
    returnDate: issueDate,
    status: "Returned",
    returnedBy: adminUser._id,
  });

  await Activity.insertMany([
    {
      type: "book-add",
      text: 'Book added: "Clean Code" by Robert Martin',
      time: new Date(Date.now() - 3600 * 1000 * 4),
      actor: adminUser._id,
    },
    {
      type: "member-add",
      text: "Added student Aarav Kumar (ID: 26RVS01)",
      time: new Date(Date.now() - 3600 * 1000 * 3),
      actor: adminUser._id,
    },
    {
      type: "issue",
      text: 'Issued 1 copy/copies of "Clean Code" to Aarav Kumar (Borrower ID: 26RVS01)',
      time: new Date(Date.now() - 3600 * 1000 * 2),
      actor: adminUser._id,
    },
    {
      type: "return",
      text: 'Book returned: "Operating System Concepts" by Prof Rajesh',
      time: new Date(Date.now() - 3600 * 1000),
      actor: adminUser._id,
    },
  ]);

  await Contact.create({
    name: "Divya Sharma",
    email: "divya.sharma@rvs.edu",
    subject: "New book request",
    message: "Could you please add Designing Data-Intensive Applications to the library?",
    status: "new",
  });

  console.log("Database seeded successfully!");
  console.log("Seed user credentials are configured through environment variables.");
  process.exit(0);
}

seedDatabase().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
