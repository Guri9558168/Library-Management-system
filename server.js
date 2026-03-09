const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const methodOverride = require("method-override");
const path = require("path");

const Book = require("./models/Book");
const Issue = require("./models/Issue");

dotenv.config();

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// DB connect
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("Mongo error:", err));

// Home
app.get("/", async (req, res) => {
  const totalBooks = await Book.countDocuments();
  const issuedCount = await Issue.countDocuments({ status: "issued" });
  res.render("index", { totalBooks, issuedCount });
});

// ---------------- BOOKS ----------------

// List books
app.get("/books", async (req, res) => {
  const books = await Book.find().sort({ createdAt: -1 });
  res.render("books", { books });
});

// Add book form
app.get("/books/new", (req, res) => {
  res.render("addBook");
});

// Add book
app.post("/books", async (req, res) => {
  const { title, author, isbn, category, totalCopies } = req.body;
  const copies = Number(totalCopies);

  await Book.create({
    title,
    author,
    isbn,
    category,
    totalCopies: copies,
    availableCopies: copies
  });

  res.redirect("/books");
});

// Delete book
app.delete("/books/:id", async (req, res) => {
  await Book.findByIdAndDelete(req.params.id);
  res.redirect("/books");
});

// Update book copies (simple)
app.put("/books/:id", async (req, res) => {
  const { totalCopies } = req.body;
  const book = await Book.findById(req.params.id);

  const newTotal = Number(totalCopies);
  const issued = book.totalCopies - book.availableCopies; // already issued count
  const newAvailable = Math.max(newTotal - issued, 0);

  book.totalCopies = newTotal;
  book.availableCopies = newAvailable;
  await book.save();

  res.redirect("/books");
});

// ---------------- ISSUE / RETURN ----------------

// Issue form
app.get("/issue", async (req, res) => {
  const books = await Book.find({ availableCopies: { $gt: 0 } });
  res.render("issueBook", { books });
});

// Issue book
app.post("/issue", async (req, res) => {
  const { bookId, studentName, studentId } = req.body;
  const book = await Book.findById(bookId);

  if (!book || book.availableCopies <= 0) {
    return res.status(400).send("Book not available");
  }

  // decrease available copies
  book.availableCopies -= 1;
  await book.save();

  await Issue.create({ book: book._id, studentName, studentId });

  res.redirect("/issues");
});

// List issues
app.get("/issues", async (req, res) => {
  const issues = await Issue.find().populate("book").sort({ createdAt: -1 });
  res.render("issues", { issues });
});

// Return book
app.put("/issues/:id/return", async (req, res) => {
  const issue = await Issue.findById(req.params.id).populate("book");

  if (!issue || issue.status === "returned") return res.redirect("/issues");

  issue.status = "returned";
  issue.returnDate = new Date();
  await issue.save();

  // increase available copies
  const book = await Book.findById(issue.book._id);
  book.availableCopies += 1;
  await book.save();

  res.redirect("/issues");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

