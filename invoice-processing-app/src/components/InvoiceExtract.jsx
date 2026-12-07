import "../App.css";

function InvoiceExtract({
  invoice,
  isExtracting,
  error,
  onExtract,
}) {
  const isPdf =
    invoice.fileType === "application/pdf" ||
    invoice.originalName?.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    return <span className="no-preview">PDF only</span>;
  }

  return (
    <div className="invoice-extract">
      <button
        type="button"
        className="preview-button"
        onClick={() => onExtract(invoice)}
        disabled={isExtracting}
      >
        {isExtracting ? "Extracting..." : "Extract Text"}
      </button>

      {error && <p className="invoice-error">{error}</p>}
    </div>
  );
}

export default InvoiceExtract;