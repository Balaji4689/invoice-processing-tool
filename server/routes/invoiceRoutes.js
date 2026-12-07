const express = require("express");
const router = express.Router();

const {
  uploadInvoice,
  getInvoices,
  extractInvoiceText,
  updateInvoice,
  confirmInvoice,
  deleteInvoice,
} = require("../controllers/invoiceController");

const upload = require("../middleware/uploadMiddleware");

router.post(
  "/upload",
  (req, res, next) => {
    upload.single("invoice")(req, res, (error) => {
      if (error) {
        console.error("Multer error:", error.message);

        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      next();
    });
  },
  uploadInvoice
);

router.get("/", getInvoices);
router.post("/:id/extract", extractInvoiceText);
router.put("/:id", updateInvoice);
router.patch("/:id/confirm", confirmInvoice);
router.delete("/:id", deleteInvoice);

module.exports = router;