const express = require("express");
const bookController = require("../controllers/bookController");
const { protect, authorize } = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { uploadCover } = require("../middleware/upload");
const { bookCreateSchema, bookUpdateSchema, bulkIdsSchema } = require("../validation/schemas");

const router = express.Router();

router.use(protect);

router.get("/", bookController.listBooks);
router.delete("/bulk", authorize("admin"), validate(bulkIdsSchema), bookController.bulkDeleteBooks);
router.get("/:id", bookController.getBookById);
router.post("/", uploadCover.single("cover"), validate(bookCreateSchema), bookController.createBook);
router.put(
  "/:id",
  authorize("admin"),
  uploadCover.single("cover"),
  validate(bookUpdateSchema),
  bookController.updateBook
);
router.delete("/:id", authorize("admin"), bookController.deleteBook);

module.exports = router;
