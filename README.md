**Invoice Processing Tool: Balaji Reddy**

**The problem, in my words**

-The council receives many supplier invoices as PDFs and scans. Staff manually enter invoice details into their payment system, 
which takes time and can lead to errors, including duplicate payments.

-I built a web application that lets a clerk upload an invoice, view the extracted information, correct fields, save the changes, and mark the invoice as reviewed. 
The goal is to reduce manual data entry while keeping a person responsible for checking the information.



**Questions I asked (and the answers), and questions I'd still ask**

I did not have access to the council’s staff or systems, so I could not get answers to these questions. I would ask:

- Which invoice fields are required by the payment system?
- What formats do invoices arrive in: digital PDFs, scanned PDFs, or images?
- How should the system handle fields that are missing or extracted incorrectly?
- What information should be used to identify duplicate invoices?
- Should deleting an invoice permanently remove it, or should it be retained for audit purposes?
- Does “reviewed” mean checked by a clerk, or approved for payment?
- Are there privacy, security, or data-retention requirements for supplier invoices?


**Assumptions I made**

- The first version handles PDFs containing selectable text.
- The clerk checks extracted fields against the original invoice and can edit them before saving.
- Invoice details are stored in MongoDB.
- Marking an invoice as reviewed records that a user has checked it; it does not approve or initiate payment.
- The delete option removes the invoice record and uploaded file. A real council workflow may require an audit trail or retention policy.
- Scanned PDFs and image-based invoices may require OCR, which is not implemented in this version.
- The current extraction uses PDF text extraction and field-parsing logic; it does not use an AI model to extract invoice data.

**
What I built and how to run it**

The application uses React for the frontend, Node.js and Express for the backend, and MongoDB for storing invoice records and parsed data.

**Main workflow**

- Upload a PDF invoice.
- Extract its selectable text and parse it into invoice fields.
- Display the fields in an editable form.
- Save corrected fields to MongoDB.
- Mark the invoice as reviewed.
- Preview or delete an uploaded invoice.


**Setup.  Backend**

cd server
npm install

Configure the environment variables required by the backend, including the MongoDB connection string.

Start the backend using the start command in server/package.json.

**Frontend**

cd client
npm install
npm run dev


**How I checked it works**

I manually checked the upload, extraction, editing, saving, reviewing, preview, and delete flows.

I compared extracted values with the original invoice and checked that edited values were saved in MongoDB. The extraction can misread or miss values, 
so the clerk needs to verify the fields before marking an invoice as reviewed.


**Verification log**
I will record at least five test invoices, including messy examples, and document the actual results below.


**How I used AI tools**

-I used AI assistants as development support. I asked for help understanding implementation options, troubleshooting errors, reviewing and improving code, 
and adding features such as invoice confirmation and deletion.
-I tested the suggested changes in my project and adapted them to fit my existing code. I am responsible for the submitted code and for checking that 
the application behaves as expected. AI assistance was used during development; the current invoice extraction itself uses PDF text extraction and parsing logic, not an AI model.

**What I'd do next with more time**

- Add OCR for scanned invoices and image-based documents.
- Use an AI-based extraction approach and show confidence or uncertainty for extracted fields.
- Add validation for line-item calculations, tax, and totals.
- Improve duplicate detection using supplier, invoice number, and amount.
- Add an audit history for edits, reviews, and deletions.
- Add authentication and access controls.
- Add automated tests and deploy the application with production configuration.


**Demo**
Link -> 
