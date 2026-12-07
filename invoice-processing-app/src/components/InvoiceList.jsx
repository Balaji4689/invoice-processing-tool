import { useEffect, useState } from "react";
import "../App.css";
import InvoiceExtract from "./InvoiceExtract";
import InvoiceDetails from "./InvoiceDetails";

const API_URL = "https://invoice-processing-tool-8nre.onrender.com";

function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [extractingId, setExtractingId] = useState(null);
  const [extractedTexts, setExtractedTexts] = useState({});
  const [parsedInvoices, setParsedInvoices] = useState({});
  const [extractErrors, setExtractErrors] = useState({});
  const [selectedExtractedInvoice, setSelectedExtractedInvoice] =
    useState(null);

  const [savingInvoiceId, setSavingInvoiceId] = useState(null);
  const [confirmingInvoiceId, setConfirmingInvoiceId] = useState(null);
  const [deletingInvoiceId, setDeletingInvoiceId] = useState(null);
  const [saveMessages, setSaveMessages] = useState({});

  // Fetch all invoices from MongoDB
  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const response = await fetch(`${API_URL}/api/invoices`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch invoices");
        }

        setInvoices(data.invoices || []);
      } catch (err) {
        setError(err.message || "Unable to fetch invoices");
      } finally {
        setLoading(false);
      }
    };

    fetchInvoices();
  }, []);

  // Build the URL used to preview an uploaded PDF
  const getFileUrl = (invoice) => {
    if (!invoice.fileName) {
      return "";
    }

    return `${API_URL}/uploads/invoices/${encodeURIComponent(
      invoice.fileName
    )}`;
  };

  // Display saved data if available; otherwise extract from the PDF
  const handleExtract = async (invoice) => {
    setExtractingId(invoice._id);

    setExtractErrors((previous) => ({
      ...previous,
      [invoice._id]: "",
    }));

    setSaveMessages((previous) => ({
      ...previous,
      [invoice._id]: "",
    }));

    // Use data already saved in MongoDB
    if (invoice.parsedData && Object.keys(invoice.parsedData).length > 0) {
      setParsedInvoices((previous) => ({
        ...previous,
        [invoice._id]: invoice.parsedData,
      }));

      setExtractedTexts((previous) => ({
        ...previous,
        [invoice._id]: invoice.extractedData || "",
      }));

      setSelectedExtractedInvoice(invoice);
      setExtractingId(null);
      return;
    }

    // No saved parsed data: extract from the original PDF
    try {
      const response = await fetch(
        `${API_URL}/api/invoices/${invoice._id}/extract`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error
            ? `${data.message || "Failed to extract PDF text"}: ${data.error}`
            : data.message || "Failed to extract PDF text"
        );
      }

      const extractedText = data.extractedText || "";
      const parsedData = data.parsedData || {};

      setExtractedTexts((previous) => ({
        ...previous,
        [invoice._id]: extractedText || "No text was returned.",
      }));

      setParsedInvoices((previous) => ({
        ...previous,
        [invoice._id]: parsedData,
      }));

      const updatedInvoice = {
        ...invoice,
        parsedData,
        extractedData: extractedText,
      };

      setSelectedExtractedInvoice(updatedInvoice);

      setInvoices((previous) =>
        previous.map((item) =>
          item._id === invoice._id ? updatedInvoice : item
        )
      );
    } catch (err) {
      setExtractErrors((previous) => ({
        ...previous,
        [invoice._id]: err.message || "Unable to extract text",
      }));
    } finally {
      setExtractingId(null);
    }
  };

  // Save edited invoice data to MongoDB
  const handleSaveInvoice = async (invoiceId, parsedData) => {
    setSavingInvoiceId(invoiceId);

    setSaveMessages((previous) => ({
      ...previous,
      [invoiceId]: "",
    }));

    try {
      const response = await fetch(`${API_URL}/api/invoices/${invoiceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ parsedData }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save invoice");
      }

      const savedInvoice = data.invoice;
      const savedParsedData = savedInvoice?.parsedData || parsedData;

      setParsedInvoices((previous) => ({
        ...previous,
        [invoiceId]: savedParsedData,
      }));

      setInvoices((previous) =>
        previous.map((invoice) =>
          invoice._id === invoiceId
            ? {
                ...invoice,
                ...(savedInvoice || {}),
                parsedData: savedParsedData,
              }
            : invoice
        )
      );

      setSelectedExtractedInvoice((previous) =>
        previous && previous._id === invoiceId
          ? {
              ...previous,
              ...(savedInvoice || {}),
              parsedData: savedParsedData,
            }
          : previous
      );

      setSaveMessages((previous) => ({
        ...previous,
        [invoiceId]: "Invoice changes saved successfully.",
      }));
    } catch (err) {
      setSaveMessages((previous) => ({
        ...previous,
        [invoiceId]: err.message || "Unable to save invoice",
      }));
    } finally {
      setSavingInvoiceId(null);
    }
  };

  // Confirm the invoice through the backend PATCH endpoint
  const handleConfirm = async (invoiceId) => {
    setConfirmingInvoiceId(invoiceId);

    setSaveMessages((previous) => ({
      ...previous,
      [invoiceId]: "",
    }));

    try {
      const response = await fetch(
        `${API_URL}/api/invoices/${invoiceId}/confirm`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to confirm invoice");
      }

      const confirmedInvoice = data.invoice;

      setInvoices((previous) =>
        previous.map((invoice) =>
          invoice._id === invoiceId
            ? {
                ...invoice,
                ...(confirmedInvoice || {}),
              }
            : invoice
        )
      );

      setSelectedExtractedInvoice((previous) =>
        previous && previous._id === invoiceId
          ? {
              ...previous,
              ...(confirmedInvoice || {}),
            }
          : previous
      );

      setSaveMessages((previous) => ({
        ...previous,
        [invoiceId]: "Invoice confirmed successfully.",
      }));
    } catch (err) {
      setSaveMessages((previous) => ({
        ...previous,
        [invoiceId]: err.message || "Unable to confirm invoice",
      }));
    } finally {
      setConfirmingInvoiceId(null);
    }
  };

  // Delete an invoice from MongoDB and the uploaded file
  const handleDeleteInvoice = async (invoice) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${invoice.originalName}"?`
    );

    if (!confirmed) {
      return;
    }

    setDeletingInvoiceId(invoice._id);

    try {
      const response = await fetch(
        `${API_URL}/api/invoices/${invoice._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete invoice");
      }

      // Remove the deleted invoice from the list
      setInvoices((previous) =>
        previous.filter((item) => item._id !== invoice._id)
      );

      // Close details or preview if they belong to this invoice
      setSelectedExtractedInvoice((previous) =>
        previous?._id === invoice._id ? null : previous
      );

      setSelectedInvoice((previous) =>
        previous?._id === invoice._id ? null : previous
      );

      // Clear local data for this invoice
      setParsedInvoices((previous) => {
        const updated = { ...previous };
        delete updated[invoice._id];
        return updated;
      });

      setExtractedTexts((previous) => {
        const updated = { ...previous };
        delete updated[invoice._id];
        return updated;
      });

      setExtractErrors((previous) => {
        const updated = { ...previous };
        delete updated[invoice._id];
        return updated;
      });

      setSaveMessages((previous) => {
        const updated = { ...previous };
        delete updated[invoice._id];
        return updated;
      });
    } catch (err) {
      window.alert(err.message || "Unable to delete invoice");
    } finally {
      setDeletingInvoiceId(null);
    }
  };

  if (loading) {
    return (
      <div className="invoice-list-container">
        <p className="invoice-loading">Loading invoices...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="invoice-list-container">
        <p className="invoice-error">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="invoice-list-container">
      <h2>Uploaded Invoices</h2>

      {invoices.length === 0 ? (
        <p className="invoice-empty">No invoices uploaded yet.</p>
      ) : (
        <div className="invoice-table-wrapper">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Type</th>
                <th>Size</th>
                <th>Uploaded At</th>
                <th>Preview</th>
                <th>Extract Text</th>
                <th>Delete</th>
              </tr>
            </thead>

            <tbody>
              {invoices.map((invoice) => {
                const isPdf =
                  invoice.fileType === "application/pdf" ||
                  invoice.originalName?.toLowerCase().endsWith(".pdf");

                return (
                  <tr key={invoice._id}>
                    <td>{invoice.originalName}</td>
                    <td>{invoice.fileType}</td>

                    <td>
                      {typeof invoice.fileSize === "number"
                        ? `${(invoice.fileSize / 1024).toFixed(2)} KB`
                        : "—"}
                    </td>

                    <td>
                      {invoice.createdAt
                        ? new Date(invoice.createdAt).toLocaleString()
                        : "—"}
                    </td>

                    <td>
                      {isPdf ? (
                        <button
                          type="button"
                          className="preview-button"
                          onClick={() => setSelectedInvoice(invoice)}
                        >
                          Preview PDF
                        </button>
                      ) : (
                        <span className="no-preview">PDF only</span>
                      )}
                    </td>

                    <td>
                      <InvoiceExtract
                        invoice={invoice}
                        isExtracting={extractingId === invoice._id}
                        error={extractErrors[invoice._id]}
                        onExtract={handleExtract}
                      />
                    </td>

                    <td>
                      <button
                        type="button"
                        className="delete-invoice-button"
                        onClick={() => handleDeleteInvoice(invoice)}
                        disabled={deletingInvoiceId === invoice._id}
                      >
                        {deletingInvoiceId === invoice._id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Extracted text and editable invoice details */}
      {selectedExtractedInvoice && (
        <section className="extracted-invoice-section">
          <div className="extracted-invoice-header">
            <h3>
              Extracted Results — {selectedExtractedInvoice.originalName}
            </h3>

            <button
              type="button"
              className="close-preview-button"
              onClick={() => setSelectedExtractedInvoice(null)}
            >
              Close
            </button>
          </div>

          <InvoiceDetails
            invoice={selectedExtractedInvoice}
            parsedData={
              parsedInvoices[selectedExtractedInvoice._id] ||
              selectedExtractedInvoice.parsedData ||
              {}
            }
            onSave={handleSaveInvoice}
            onConfirm={handleConfirm}
            isSaving={savingInvoiceId === selectedExtractedInvoice._id}
            isConfirming={
              confirmingInvoiceId === selectedExtractedInvoice._id
            }
            saveMessage={saveMessages[selectedExtractedInvoice._id]}
          />

          <h4>Original Extracted Text</h4>
          <pre className="extracted-text-container">
            {extractedTexts[selectedExtractedInvoice._id] ||
              selectedExtractedInvoice.extractedData ||
              ""}
          </pre>
        </section>
      )}

      {/* PDF preview */}
      {selectedInvoice && (
        <div className="pdf-preview">
          <div className="pdf-preview-header">
            <h3>{selectedInvoice.originalName}</h3>

            <button
              type="button"
              className="close-preview-button"
              onClick={() => setSelectedInvoice(null)}
            >
              Close Preview
            </button>
          </div>

          <iframe
            title={`Preview of ${selectedInvoice.originalName}`}
            src={getFileUrl(selectedInvoice)}
            className="pdf-frame"
          />
        </div>
      )}
    </div>
  );
}

export default InvoiceList;
