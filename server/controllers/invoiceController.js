const Invoice = require("../models/Invoice");
const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");

// Upload invoice and save its details in MongoDB
const uploadInvoice = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an invoice file",
      });
    }

    const { originalname, filename, path: filePath, mimetype, size } = req.file;

    const invoice = await Invoice.create({
      originalName: originalname,
      fileName: filename,
      filePath,
      fileType: mimetype,
      fileSize: size,
    });

    return res.status(201).json({
      success: true,
      message: "Invoice uploaded successfully",
      invoice,
    });
  } catch (error) {
    console.error("Invoice upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload invoice",
      error: error.message,
    });
  }
};

// Get all uploaded invoices
const getInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      invoices,
    });
  } catch (error) {
    console.error("Get invoices error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch invoices",
      error: error.message,
    });
  }
};

// Convert extracted PDF text into structured invoice data
const parseInvoiceText = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const findValue = (regex) => {
    const line = lines.find((item) => regex.test(item));
    if (!line) return "";

    const match = line.match(regex);
    return match?.[1]?.trim() || "";
  };

  const toNumber = (value) => {
    if (!value) return null;
    return Number(value.replace(/,/g, ""));
  };

  const seller = findValue(/^Seller\s*:\s*(.+)$/i);
  const invoiceNumber = findValue(/^Invoice\s*Number\s*:\s*(.+)$/i);
  const invoiceDate = findValue(/^Invoice\s*Date\s*:\s*(.+)$/i);
  const dueDate = findValue(/^Due\s*Date\s*:\s*(.+)$/i);
  const customer = findValue(/^Bill\s*To\s*:\s*(.+)$/i);

  const subtotal = findValue(
    /^Subtotal\s*:\s*₹?\s*([\d,]+(?:\.\d{1,2})?)/i
  );

  const tax = findValue(
    /^Tax\s*\([^)]*\)\s*:\s*₹?\s*([\d,]+(?:\.\d{1,2})?)/i
  );

  const total = findValue(
    /^Total\s*:\s*₹?\s*([\d,]+(?:\.\d{1,2})?)/i
  );

  // Expected layout:
  // Item Quantity Unit Price Amount
  // A4 Copy Paper (5 reams) 5
  // ₹285.00 ₹1,425.00
  const items = [];

  const itemHeaderIndex = lines.findIndex((line) =>
    /^Item\s+Quantity\s+Unit\s+Price\s+Amount$/i.test(line)
  );

  if (itemHeaderIndex !== -1) {
    for (let i = itemHeaderIndex + 1; i < lines.length - 1; i += 2) {
      const itemLine = lines[i];
      const priceLine = lines[i + 1];

      if (/^(Subtotal|Tax|Total)\s*:/i.test(itemLine)) {
        break;
      }

      const itemMatch = itemLine.match(/^(.*?)\s+(\d+(?:\.\d+)?)$/);

      const priceMatch = priceLine?.match(
        /₹?\s*([\d,]+(?:\.\d{1,2})?)\s+₹?\s*([\d,]+(?:\.\d{1,2})?)/
      );

      if (itemMatch && priceMatch) {
        items.push({
          description: itemMatch[1].trim(),
          quantity: Number(itemMatch[2]),
          unitPrice: toNumber(priceMatch[1]),
          amount: toNumber(priceMatch[2]),
        });
      }
    }
  }

  return {
    seller,
    invoiceNumber,
    invoiceDate,
    dueDate,
    customer,
    items,
    subtotal: toNumber(subtotal),
    tax: toNumber(tax),
    total: toNumber(total),
  };
};

// Extract text from an uploaded PDF and save raw + structured data
const extractInvoiceText = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    if (!invoice.filePath || !fs.existsSync(invoice.filePath)) {
      return res.status(404).json({
        success: false,
        message: "Uploaded PDF file not found on the server",
      });
    }

    console.log("PDF path:", invoice.filePath);

    const fileBuffer = fs.readFileSync(invoice.filePath);

    console.log("File size:", fileBuffer.length);
    console.log("PDF header:", fileBuffer.subarray(0, 8).toString());

    if (fileBuffer.length === 0) {
      return res.status(400).json({
        success: false,
        message: "The uploaded PDF file is empty",
      });
    }

    const pdfHeader = fileBuffer.subarray(0, 5).toString();

    if (pdfHeader !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "The uploaded file does not appear to be a valid PDF",
      });
    }

    console.log("Starting PDF parsing...");

    const pdfData = await pdfParse(fileBuffer);

    console.log("PDF parsing completed.");

    const extractedText = (pdfData.text || "").trim();

    if (!extractedText) {
      return res.status(400).json({
        success: false,
        message:
          "No selectable text found. This PDF may be scanned and require OCR.",
      });
    }

    const parsedData = parseInvoiceText(extractedText);

    invoice.extractedData = extractedText;
    invoice.parsedData = parsedData;
    invoice.status = "ready_for_review";

    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "PDF text extracted and invoice fields parsed",
      extractedText,
      parsedData,
    });
  } catch (error) {
    console.error("PDF extraction error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to extract PDF text",
      error: error.message,
    });
  }
};

// Save edited invoice fields
const updateInvoice = async (req, res) => {
  try {
    const { parsedData } = req.body;

    if (
      !parsedData ||
      typeof parsedData !== "object" ||
      Array.isArray(parsedData)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid invoice data",
      });
    }

    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    invoice.parsedData = parsedData;
    invoice.status = "reviewed";

    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "Invoice details saved successfully",
      invoice,
    });
  } catch (error) {
    console.error("Update invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save invoice details",
      error: error.message,
    });
  }
};

// Mark invoice as reviewed
const confirmInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    invoice.status = "reviewed";
    await invoice.save();

    return res.status(200).json({
      success: true,
      message: "Invoice confirmed successfully",
      invoice,
    });
  } catch (error) {
    console.error("Confirm invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to confirm invoice",
      error: error.message,
    });
  }
};

// Delete invoice from MongoDB and remove its uploaded file
const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    // Only delete files stored in the invoice uploads directory
    const uploadsDirectory = path.resolve(__dirname, "../uploads/invoices");
    const filePath = invoice.filePath
      ? path.resolve(invoice.filePath)
      : "";

    if (
      filePath &&
      filePath.startsWith(uploadsDirectory + path.sep) &&
      fs.existsSync(filePath)
    ) {
      await fs.promises.unlink(filePath);
    }

    await Invoice.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Invoice deleted successfully",
    });
  } catch (error) {
    console.error("Delete invoice error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete invoice",
      error: error.message,
    });
  }
};

module.exports = {
  uploadInvoice,
  getInvoices,
  extractInvoiceText,
  updateInvoice,
  confirmInvoice,
  deleteInvoice,
};