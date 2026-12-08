const Activity = require("../models/Activity");

async function logActivity(type, text, actorId = null) {
  await Activity.create({
    type,
    text,
    time: new Date(),
    actor: actorId,
  });
}

function getDueDate(issueDate) {
  if (!issueDate || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) return "";
  const [year, month, day] = issueDate.split("-").map(Number);
  const dueMonth = (month % 12) + 1;
  const dueYear = year + Math.floor(month / 12);
  const dueDay = Math.min(day, new Date(dueYear, dueMonth, 0).getDate());
  return `${dueYear}-${String(dueMonth).padStart(2, "0")}-${String(dueDay).padStart(2, "0")}`;
}

function getTodayIsoDate() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

module.exports = {
  logActivity,
  getDueDate,
  getTodayIsoDate,
};
