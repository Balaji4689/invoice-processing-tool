
import { useState } from "react";
import "../App.css";

function InvoiceUpload() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select an invoice");
      setStatus("error");
      return;
    }

    const formData = new FormData();
    formData.append("invoice", file);

    try {
      const response = await fetch(
        "https://invoice-processing-tool-8nre.onrender.com/api/invoices/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setMessage(data.message);
      setStatus("success");
      setFile(null);
    } catch (error) {
  console.error("Upload error:", error);

  setMessage(
    error instanceof TypeError
      ? "Cannot connect to backend. Check whether the server is running."
      : error.message || "Upload failed"
  );

  setStatus("error");

    }
  };

  return (
    <div className="invoice-container">
      <h2>Upload Invoice</h2>

      <p className="invoice-description">
        Upload your supplier invoice for processing.
      </p>

      <label className="upload-area">
        <div className="upload-icon">📄</div>

        <p>
          <span>Click to browse</span> or select an invoice
        </p>

        <p>PDF, JPG or PNG</p>
        <input type="file"  accept=".pdf,.jpg,.jpeg,.png"  className="file-input" onChange={(e) => { setFile(e.target.files[0]);
        setMessage("");
        setStatus("");
        }}/>
      </label>

      {file && (
        <p className="file-name">
          Selected file: {file.name}
        </p>
      )}

      <button  className="upload-button"  onClick={handleUpload}  disabled={!file}>
        Upload Invoice
      </button>

      {message && (
        <p className={`upload-message ${status}`}>
          {message}
        </p>
      )}
    </div>
  );
}

export default InvoiceUpload;
