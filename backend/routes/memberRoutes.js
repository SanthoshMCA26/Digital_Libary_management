const express = require("express");
const memberController = require("../controllers/memberController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { memberCreateSchema, bulkIdsSchema } = require("../validation/schemas");

const router = express.Router();

router.use(protect);

router.get("/", memberController.listMembers);
router.delete("/bulk", authorize("admin"), validate(bulkIdsSchema), memberController.bulkDeleteMembers);
router.get("/:id", memberController.getMemberById);
router.post("/", validate(memberCreateSchema), memberController.createMember);
router.put("/:id", authorize("admin"), validate(memberCreateSchema), memberController.updateMember);
router.delete("/:id", authorize("admin"), memberController.deleteMember);

module.exports = router;
