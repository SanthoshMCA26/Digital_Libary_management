const express = require("express");
const issueController = require("../controllers/issueController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { issueCreateSchema, issueUpdateSchema, bulkIdsSchema } = require("../validation/schemas");

const router = express.Router();

router.use(protect);

router.get("/", issueController.listIssues);
router.delete("/bulk", authorize("admin"), validate(bulkIdsSchema), issueController.bulkDeleteIssues);
router.post("/", validate(issueCreateSchema), issueController.createIssue);
router.put("/:issueId", authorize("admin"), validate(issueUpdateSchema), issueController.updateIssue);
router.delete("/:issueId", authorize("admin"), issueController.deleteIssue);

module.exports = router;
