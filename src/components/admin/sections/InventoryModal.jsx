import { useState, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import {
  adminOverlay,
  adminShell,
  headingLabel,
  primaryButton,
  secondaryButton,
} from "../theme";

const InventoryModal = ({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  editingBook,
}) => {
  const initialFormData = useMemo(
    () => ({
      title: editingBook?.title || "",
      author: editingBook?.author || "",
      isbn: editingBook?.isbn || "",
      department: editingBook?.department || "",
      condition: editingBook?.condition || "like-new",
      askingPrice: editingBook?.askingPrice || "",
      estimatedValue: editingBook?.estimatedValue || "",
      quantity: editingBook?.quantity || 1,
      description: editingBook?.description || "",
      image1: null,
      image2: null,
      image1Preview: null,
      image2Preview: null,
    }),
    [editingBook]
  );

  const [formData, setFormData] = useState(initialFormData);

  useEffect(() => {
    setFormData(initialFormData);
  }, [initialFormData]);

  const [errors, setErrors] = useState({});

  const departments = [
    { code: "COAB", label: "Accountancy & Business" },
    { code: "CICTE", label: "Information Tech & Engineering" },
    { code: "CONAHS", label: "Nursing & Allied Health" },
    { code: "CHM", label: "Hospitality Management" },
    { code: "POLSCI", label: "Political Science" },
    { code: "GENED", label: "General Education" },
  ];

  const conditions = [
    { value: "like-new", label: "Like New" },
    { value: "good", label: "Good" },
    { value: "fair", label: "Fair" },
    { value: "worn", label: "Worn" },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleImageChange = (e, imageNum) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          [`image${imageNum}`]: file,
          [`image${imageNum}Preview`]: reader.result,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.author.trim()) newErrors.author = "Author is required";
    if (!formData.department) newErrors.department = "Department is required";
    if (!formData.askingPrice)
      newErrors.askingPrice = "Asking price is required";
    if (!formData.image1) newErrors.image1 = "First image is required";
    if (!formData.image2) newErrors.image2 = "Second image is required";
    if (formData.quantity < 1)
      newErrors.quantity = "Quantity must be at least 1";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    await onSubmit(formData);
    setFormData({
      title: "",
      author: "",
      isbn: "",
      department: "",
      condition: "like-new",
      askingPrice: "",
      estimatedValue: "",
      quantity: 1,
      description: "",
      image1: null,
      image2: null,
      image1Preview: null,
      image2Preview: null,
    });
    setErrors({});
  };

  if (!isOpen) return null;

  const inputClass =
    "w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-2 text-sm text-slate-700 shadow-sm shadow-slate-900/5 outline-none focus:border-emerald-300 focus:ring-2 focus:ring-emerald-100";
  const labelClass = "mb-2 block text-sm font-semibold text-slate-800";
  const errorClass = "mt-1 text-xs text-rose-600";

  return (
    <div className={adminOverlay}>
      <div className={`${adminShell} max-w-3xl`}>
        <div className="sticky top-0 flex items-center justify-between border-b border-emerald-50/70 bg-white/95 px-6 py-5">
          <div>
            <p className={headingLabel}>
              {editingBook ? "edit listing" : "new listing"}
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">
              {editingBook ? editingBook.title : "Add book to inventory"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 text-xl text-slate-500 transition hover:text-emerald-600 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          {/* Title & Author */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Book Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Accounting Principles Vol. 1"
                className={inputClass}
              />
              {errors.title && <p className={errorClass}>{errors.title}</p>}
            </div>

            <div>
              <label className={labelClass}>Author *</label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleInputChange}
                placeholder="e.g., John Smith"
                className={inputClass}
              />
              {errors.author && <p className={errorClass}>{errors.author}</p>}
            </div>
          </div>

          {/* ISBN & Department */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>ISBN (Optional)</label>
              <input
                type="text"
                name="isbn"
                value={formData.isbn}
                onChange={handleInputChange}
                placeholder="978-0-1234-5678-9"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Department *</label>
              <select
                name="department"
                value={formData.department}
                onChange={handleInputChange}
                className={inputClass}
              >
                <option value="">Select department...</option>
                {departments.map((dept) => (
                  <option key={dept.code} value={dept.code}>
                    {dept.label}
                  </option>
                ))}
              </select>
              {errors.department && (
                <p className={errorClass}>{errors.department}</p>
              )}
            </div>
          </div>

          {/* Condition & Quantity */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Condition</label>
              <select
                name="condition"
                value={formData.condition}
                onChange={handleInputChange}
                className={inputClass}
              >
                {conditions.map((cond) => (
                  <option key={cond.value} value={cond.value}>
                    {cond.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Quantity *</label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                min="1"
                className={inputClass}
              />
              {errors.quantity && (
                <p className={errorClass}>{errors.quantity}</p>
              )}
            </div>
          </div>

          {/* Pricing */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Asking Price (PHP) *</label>
              <input
                type="number"
                name="askingPrice"
                value={formData.askingPrice}
                onChange={handleInputChange}
                placeholder="e.g., 650"
                min="0"
                step="10"
                className={inputClass}
              />
              {errors.askingPrice && (
                <p className={errorClass}>{errors.askingPrice}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Estimated Market Value (PHP)</label>
              <input
                type="number"
                name="estimatedValue"
                value={formData.estimatedValue}
                onChange={handleInputChange}
                placeholder="e.g., 850"
                min="0"
                step="10"
                className={inputClass}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className={labelClass}>Description (Optional)</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Add notes about condition, highlights, or any additional details..."
              rows="3"
              className={`${inputClass} min-h-[120px]`}
            />
          </div>

          {/* Images */}
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { num: 1, label: "Front" },
              { num: 2, label: "Back" },
            ].map(({ num, label }) => (
              <div key={num}>
                <label className={labelClass}>{label} Cover *</label>
                <div className="relative">
                  {formData[`image${num}Preview`] ? (
                    <div className="relative">
                      <img
                        src={formData[`image${num}Preview`]}
                        alt={`Preview ${num}`}
                        className="h-40 w-full rounded-2xl object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            [`image${num}`]: null,
                            [`image${num}Preview`]: null,
                          }))
                        }
                        className="absolute right-2 top-2 rounded-full bg-rose-500 p-1 text-white transition hover:bg-rose-600"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-40 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/80 transition hover:border-emerald-300">
                      <div className="text-center">
                        <span className="text-2xl">📸</span>
                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          Click to upload
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageChange(e, num)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {errors[`image${num}`] && (
                  <p className={errorClass}>{errors[`image${num}`]}</p>
                )}
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-3 border-t border-emerald-50/70 pt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className={`${secondaryButton} flex-1 justify-center disabled:opacity-50`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className={`${primaryButton} flex-1 justify-center disabled:opacity-50`}
            >
              {isLoading
                ? editingBook
                  ? "Updating..."
                  : "Adding..."
                : editingBook
                ? "Update Book"
                : "Add to Inventory"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

InventoryModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
  editingBook: PropTypes.object,
};

export default InventoryModal;
