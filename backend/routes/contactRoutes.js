const express = require("express");
const contactController = require("../controllers/contactController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimiter");
const { contactSchema } = require("../validation/schemas");

const router = express.Router();

router.post("/", authLimiter, validate(contactSchema), contactController.submitContact);
router.get("/", protect, authorize("admin"), contactController.listContacts);
router.patch("/:id/read", protect, authorize("admin"), contactController.markContactRead);
router.delete("/:id", protect, authorize("admin"), contactController.deleteContact);

module.exports = router;
