const express = require("express");
const returnController = require("../controllers/returnController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { returnCreateSchema, bulkIdsSchema } = require("../validation/schemas");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/", returnController.listReturns);
router.delete("/bulk", validate(bulkIdsSchema), returnController.bulkDeleteReturns);
router.post("/", validate(returnCreateSchema), returnController.createReturn);
router.delete("/:id", returnController.deleteReturn);

module.exports = router;
