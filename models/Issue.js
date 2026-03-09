const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
  {
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    studentName: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true },
    issueDate: { type: Date, default: Date.now },
    returnDate: { type: Date, default: null },
    status: { type: String, enum: ["issued", "returned"], default: "issued" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Issue", issueSchema);