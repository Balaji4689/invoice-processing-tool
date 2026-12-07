import { useEffect, useState } from "react";
import "../App.css";

function InvoiceDetails({
  invoice,
  parsedData,
  onSave,
  onConfirm,
  isSaving,
  isConfirming,
  saveMessage,
}) {
  const [formData, setFormData] = useState({
    seller: "",
    invoiceNumber: "",
    invoiceDate: "",
    dueDate: "",
    customer: "",
    items: [],
    subtotal: "",
    tax: "",
    total: "",
  });

  // Load extracted or saved data into the editable form
  useEffect(() => {
    if (!parsedData) {
      return;
    }

    setFormData({
      seller: parsedData.seller || "",
      invoiceNumber: parsedData.invoiceNumber || "",
      invoiceDate: parsedData.invoiceDate || "",
      dueDate: parsedData.dueDate || "",
      customer: parsedData.customer || "",
      items: Array.isArray(parsedData.items)
        ? parsedData.items.map((item) => ({ ...item }))
        : [],
      subtotal: parsedData.subtotal ?? "",
      tax: parsedData.tax ?? "",
      total: parsedData.total ?? "",
    });
  }, [parsedData]);

  // Update a main invoice field
  const handleFieldChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Update a line-item field
  const handleItemChange = (index, field, value) => {
    setFormData((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  // Save edited data
  const handleSave = () => {
    if (onSave && invoice?._id) {
      onSave(invoice._id, formData);
    }
  };

  // Confirm invoice
  const handleConfirm = () => {
    if (onConfirm && invoice?._id) {
      onConfirm(invoice._id);
    }
  };

  if (!parsedData || Object.keys(parsedData).length === 0) {
    return (
      <div className="invoice-details">
        <p>No structured invoice data was returned.</p>
      </div>
    );
  }

  return (
    <div className="invoice-details">
      <h4>Review and Edit Invoice Details</h4>

      <div className="invoice-details-grid">
        <label>
          Seller
          <input
            name="seller"
            value={formData.seller}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Invoice Number
          <input
            name="invoiceNumber"
            value={formData.invoiceNumber}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Invoice Date
          <input
            name="invoiceDate"
            value={formData.invoiceDate}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Due Date
          <input
            name="dueDate"
            value={formData.dueDate}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Customer
          <input
            name="customer"
            value={formData.customer}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Subtotal
          <input
            name="subtotal"
            type="number"
            value={formData.subtotal}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Tax
          <input
            name="tax"
            type="number"
            value={formData.tax}
            onChange={handleFieldChange}
          />
        </label>

        <label>
          Total
          <input
            name="total"
            type="number"
            value={formData.total}
            onChange={handleFieldChange}
          />
        </label>
      </div>

      <h4>Line Items</h4>

      {formData.items.length === 0 ? (
        <p>No line items were found.</p>
      ) : (
        <div className="invoice-items-table-wrapper">
          <table className="invoice-items-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              {formData.items.map((item, index) => {
                const descriptionField =
                  item.description !== undefined ? "description" : "item";

                const unitPriceField =
                  item.unitPrice !== undefined ? "unitPrice" : "unit_price";

                return (
                  <tr key={index}>
                    <td>
                      <input
                        value={item[descriptionField] || ""}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            descriptionField,
                            event.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      <input
                        type="number"
                        value={item.quantity ?? ""}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            "quantity",
                            event.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      <input
                        type="number"
                        value={item[unitPriceField] ?? ""}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            unitPriceField,
                            event.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      <input
                        type="number"
                        value={item.amount ?? ""}
                        onChange={(event) =>
                          handleItemChange(index, "amount", event.target.value)
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="invoice-save-actions">
        <button
          type="button"
          className="save-invoice-button"
          onClick={handleSave}
          disabled={isSaving || isConfirming}
        >
          {isSaving ? "Saving..." : "Save Changes"}
        </button>

        <button
          type="button"
          className="confirm-invoice-button"
          onClick={handleConfirm}
          disabled={isSaving || isConfirming || invoice?.status === "reviewed"}
        >
          {invoice?.status === "reviewed"
            ? "Invoice Reviewed"
            : isConfirming
            ? "Confirming..."
            : "Confirm Invoice"}
        </button>

        {saveMessage && <p>{saveMessage}</p>}

        {invoice?.status === "reviewed" && (
          <p className="invoice-status">Status: Reviewed</p>
        )}
      </div>
    </div>
  );
}

export default InvoiceDetails;