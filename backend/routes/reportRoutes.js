const express = require("express");
const reportController = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("admin"), reportController.getReports);

module.exports = router;
