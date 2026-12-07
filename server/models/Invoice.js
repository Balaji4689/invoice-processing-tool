const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
    },

    fileName: {
      type: String,
      required: true,
      unique: true,
    },

    filePath: {
      type: String,
      required: true,
    },

    fileType: {
      type: String,
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "uploaded",
        "processing",
        "needs_review",
        "ready_for_review",
        "reviewed",
        "failed",
      ],
      default: "uploaded",
    },

    // Original text extracted from the PDF
    extractedData: {
      type: String,
      default: "",
    },

    // Structured invoice fields parsed from the extracted text
    parsedData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const Invoice = mongoose.model("Invoice", invoiceSchema);

module.exports = Invoice;