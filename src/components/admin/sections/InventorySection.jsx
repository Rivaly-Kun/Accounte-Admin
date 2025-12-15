import { useState } from "react";
import PropTypes from "prop-types";
import InventoryModal from "./InventoryModal";
import {
  badgeSoft,
  headingLabel,
  panelSurface,
  primaryButton,
  surfaceMuted,
} from "../theme";

const InventorySection = ({
  id,
  books,
  onAddBook,
  onEditBook,
  onDeleteBook,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [expandedDept, setExpandedDept] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingBook, setEditingBook] = useState(null);

  const departments = [
    { code: "COAB", label: "Accountancy & Business", icon: "📘" },
    { code: "CICTE", label: "Information Tech & Engineering", icon: "💻" },
    { code: "CONAHS", label: "Nursing & Allied Health", icon: "🩺" },
    { code: "CHM", label: "Hospitality Management", icon: "🍽️" },
    { code: "POLSCI", label: "Political Science", icon: "⚖️" },
    { code: "GENED", label: "General Education", icon: "📗" },
  ];

  const handleAddBook = async (formData) => {
    setIsLoading(true);
    try {
      if (editingBook) {
        await onEditBook(editingBook.id, formData);
      } else {
        await onAddBook(formData);
      }
      setIsModalOpen(false);
      setEditingBook(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditClick = (book) => {
    setEditingBook(book);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBook(null);
  };

  const toggleDept = (deptCode) => {
    setExpandedDept(expandedDept === deptCode ? null : deptCode);
    setSearchQuery("");
  };

  const getBooksByDept = (deptCode) => {
    return books.filter((book) => book.department === deptCode);
  };

  const handleDeleteClick = (book) => {
    const confirmed = window.confirm(
      `Delete "${book.title}" from ${book.department}? This cannot be undone.`
    );
    if (!confirmed) return;

    onDeleteBook(book.id);
  };

  const filterBooks = (deptBooks) => {
    if (!searchQuery.trim()) return deptBooks;
    const query = searchQuery.toLowerCase();
    return deptBooks.filter(
      (book) =>
        book.title?.toLowerCase().includes(query) ||
        book.author?.toLowerCase().includes(query) ||
        book.isbn?.toLowerCase().includes(query)
    );
  };

  return (
    <>
      <section id={id} className={`${panelSurface} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={headingLabel}>inventory</p>
            <h2 className="text-2xl font-semibold text-slate-900">
              Browse by department
            </h2>
            <p className="text-sm text-slate-500">
              Manage sourced listings by faculty and program folders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={primaryButton}
          >
            Add book
          </button>
        </div>

        <div className="space-y-4">
          {departments.map((dept) => {
            const deptBooks = getBooksByDept(dept.code);
            const isExpanded = expandedDept === dept.code;
            const filteredBooks = isExpanded ? filterBooks(deptBooks) : [];

            return (
              <div
                key={dept.code}
                className="overflow-hidden rounded-3xl border border-slate-100/80 bg-white/90 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => toggleDept(dept.code)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl" aria-hidden>
                      {isExpanded ? "📂" : "📁"}
                    </span>
                    <div>
                      <p className={headingLabel}>{dept.code}</p>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {dept.label}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-semibold text-slate-900">
                        {deptBooks.length}
                      </p>
                      <p className="text-xs text-slate-500">books</p>
                    </div>
                    <span
                      className={`text-xl text-slate-400 transition-transform ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    >
                      ▶
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100/80 bg-slate-50/60 p-4">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <span>{dept.icon}</span>
                        <span>{deptBooks.length} total listings</span>
                      </div>
                      <input
                        type="text"
                        placeholder="Search by title, author, or ISBN"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-2 text-sm text-slate-700 shadow-sm shadow-slate-900/5 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100 sm:w-80"
                      />
                    </div>

                    {filteredBooks.length === 0 ? (
                      <div className={`${surfaceMuted} text-center`}>
                        <p className="text-sm text-slate-500">
                          {searchQuery
                            ? "No books match your search"
                            : "No books in this department yet"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredBooks.map((book) => (
                          <div
                            key={book.id}
                            className="flex w-full flex-wrap items-start gap-4 rounded-2xl border border-white/80 bg-white/95 px-4 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg"
                          >
                            <div className="flex shrink-0 gap-2">
                              {book.image1Url ? (
                                <img
                                  src={book.image1Url}
                                  alt="Front cover"
                                  className="h-16 w-12 rounded-xl object-cover"
                                />
                              ) : (
                                <div className="flex h-16 w-12 items-center justify-center rounded-xl bg-slate-50 text-xl">
                                  📖
                                </div>
                              )}
                              {book.image2Url && (
                                <img
                                  src={book.image2Url}
                                  alt="Back cover"
                                  className="h-16 w-12 rounded-xl object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="truncate text-base font-semibold text-slate-900">
                                {book.title}
                              </h4>
                              <p className="text-sm text-slate-500">
                                by {book.author}
                              </p>
                              {book.isbn && (
                                <p className="text-xs text-slate-400">
                                  ISBN: {book.isbn}
                                </p>
                              )}
                              {book.description && (
                                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                  {book.description}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 flex-col items-end justify-between gap-2 text-right">
                              <div>
                                <p className="text-lg font-semibold text-slate-900">
                                  ₱{Number(book.askingPrice).toLocaleString()}
                                </p>
                                <p className="text-xs capitalize text-slate-500">
                                  {book.condition}
                                </p>
                                <span
                                  className={`${badgeSoft} mt-1 text-emerald-700`}
                                >
                                  Qty: {book.quantity}
                                </span>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditClick(book)}
                                  className="rounded-xl border border-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteClick(book)}
                                  className="rounded-xl border border-rose-100 px-3 py-1 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <InventoryModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleAddBook}
        isLoading={isLoading}
        editingBook={editingBook}
      />
    </>
  );
};

InventorySection.propTypes = {
  id: PropTypes.string.isRequired,
  books: PropTypes.arrayOf(PropTypes.object).isRequired,
  onAddBook: PropTypes.func.isRequired,
  onEditBook: PropTypes.func.isRequired,
  onDeleteBook: PropTypes.func.isRequired,
};

export default InventorySection;
