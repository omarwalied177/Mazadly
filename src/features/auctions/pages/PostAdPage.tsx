import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../shared/context/AuthContext";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calendar,
  Check,
  ChevronDown,
  DollarSign,
  Gavel,
  Image,
  Info,
  Package,
  Shield,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { createAd } from "../../../shared/api/ads";
import { fileToDataUrl } from "../../../shared/lib/files";

const categories = [
  "Electronics", "Fashion & Apparel", "Collectibles", "Jewelry & Watches",
  "Art & Antiques", "Vehicles", "Sports & Outdoors", "Musical Instruments",
  "Books & Media", "Home & Garden", "Toys & Games", "Other",
];

const conditions = [
  { label: "New", desc: "Sealed or unused", icon: "✨", color: "#10B981" },
  { label: "Like New", desc: "Used once or twice", icon: "🌟", color: "#3B82F6" },
  { label: "Used", desc: "Normal wear & tear", icon: "👍", color: "#F59E0B" },
  { label: "Refurbished", desc: "Professionally restored", icon: "🔧", color: "#8B5CF6" },
  { label: "For Parts", desc: "Not fully functional", icon: "⚠️", color: "#EF4444" },
];

const steps = [
  { id: 1, label: "Item Details", icon: Package },
  { id: 2, label: "Photos", icon: Image },
  { id: 3, label: "Pricing", icon: DollarSign },
  { id: 4, label: "Review", icon: BadgeCheck },
];

type UploadedImage = { file: File; preview: string; id: string };
type ListingType = "fixed" | "auction";

export function PostAdPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState("");

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [listingType, setListingType] = useState<ListingType>("fixed");
  const [fixedPrice, setFixedPrice] = useState("");
  const [startingBid, setStartingBid] = useState("");
  const [bidIncrement, setBidIncrement] = useState("");
  const [auctionEndDate, setAuctionEndDate] = useState("");
  const [escrowOptIn, setEscrowOptIn] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateStep = () => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!title.trim()) newErrors.title = "Title is required.";
      if (!category) newErrors.category = "Please select a category.";
      if (description.trim().length < 20) newErrors.description = "Description must be at least 20 characters.";
      if (!condition) newErrors.condition = "Please select a condition.";
    }
    if (step === 2) {
      if (images.length === 0) newErrors.images = "Please upload at least one photo.";
    }
    if (step === 3) {
      if (listingType === "fixed" && !fixedPrice) newErrors.fixedPrice = "Enter a price.";
      if (listingType === "auction") {
        if (!startingBid) newErrors.startingBid = "Enter a starting bid.";
        if (!bidIncrement) newErrors.bidIncrement = "Enter a bid increment.";
        if (!auctionEndDate) newErrors.auctionEndDate = "Set an end date.";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) setStep((s) => Math.min(s + 1, 4));
  };

  const handleBack = () => {
    setErrors({});
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleImageAdd = (files: FileList | null) => {
    if (!files) return;
    const newImages: UploadedImage[] = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 8 - images.length)
      .map((file) => ({
        file,
        preview: URL.createObjectURL(file),
        id: Math.random().toString(36).slice(2),
      }));
    setImages((prev) => [...prev, ...newImages]);
    setErrors((e) => ({ ...e, images: "" }));
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleImageAdd(e.dataTransfer.files);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const imageUrls = await Promise.all(images.map((img) => fileToDataUrl(img.file)));

      const payload: Record<string, unknown> = {
        title,
        category,
        description,
        condition,
        listingType,
        images: imageUrls,
        escrowOptIn,
      };

      if (listingType === "fixed") {
        payload.fixedPrice = Number(fixedPrice);
      } else {
        payload.startingBid = Number(startingBid);
        payload.bidIncrement = Number(bidIncrement);
        payload.auctionEndDate = auctionEndDate;
      }

      await createAd(payload, user!.token);
      setSubmitted(true);
    } catch (error) {
      console.error("Error publishing listing:", error);
      setSubmitError(error instanceof Error ? error.message : "Failed to publish listing. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#F8FAFC" }}>
        <div className="max-w-md w-full text-center bg-white rounded-3xl p-12 border" style={{ borderColor: "#E5E7EB" }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: "rgba(16,185,129,0.1)" }}>
            <Check className="w-10 h-10" style={{ color: "#10B981" }} />
          </div>
          <h2 className="mb-3" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.75rem" }}>Ad Posted!</h2>
          <p className="mb-6" style={{ color: "#8896AB", lineHeight: 1.75 }}>
            Your listing "<strong style={{ color: "#0B192C" }}>{title}</strong>" is now live. Buyers can find and bid on it immediately.
          </p>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => navigate("/")}
              className="w-full py-3.5 rounded-xl text-sm text-white transition-all hover:opacity-90"
              style={{ backgroundColor: "#0B192C", fontWeight: 700 }}
            >
              Back to Marketplace
            </button>
            <button
              onClick={() => { setSubmitted(false); setStep(1); setTitle(""); setCategory(""); setDescription(""); setCondition(""); setImages([]); setFixedPrice(""); setStartingBid(""); setBidIncrement(""); setAuctionEndDate(""); }}
              className="w-full py-3.5 rounded-xl text-sm border transition-all hover:bg-gray-50"
              style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}
            >
              Post Another Ad
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F8FAFC" }}>
      {/* Page Header */}
      <div className="border-b bg-white" style={{ borderColor: "#E5E7EB" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex items-center gap-4">
          <button
            onClick={() => navigate("/")}
            className="p-2 rounded-xl border transition-colors hover:bg-gray-50"
            style={{ borderColor: "#E5E7EB" }}
          >
            <ArrowLeft className="w-5 h-5" style={{ color: "#374151" }} />
          </button>
          <div>
            <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>Post an Ad</h1>
            <p className="text-sm mt-0.5" style={{ color: "#8896AB" }}>
              List your item for sale or start an auction in minutes.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {/* Step Indicator */}
        <div className="flex items-center gap-0 mb-10">
          {steps.map((s, i) => {
            const Icon = s.icon;
            const isCompleted = step > s.id;
            const isActive = step === s.id;
            return (
              <div key={s.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all"
                    style={{
                      borderColor: isCompleted || isActive ? "#0B192C" : "#D1D5DB",
                      backgroundColor: isCompleted ? "#0B192C" : isActive ? "rgba(11,25,44,0.06)" : "#fff",
                    }}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5 text-white" />
                    ) : (
                      <Icon className="w-4 h-4" style={{ color: isActive ? "#0B192C" : "#9CA3AF" }} />
                    )}
                  </div>
                  <span className="text-xs mt-1.5 text-center hidden sm:block" style={{ color: isActive ? "#0B192C" : "#9CA3AF", fontWeight: isActive ? 700 : 400 }}>
                    {s.label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className="flex-1 h-0.5 mt-0 sm:-mt-5 mx-2" style={{ backgroundColor: step > s.id ? "#0B192C" : "#E5E7EB" }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-2xl border p-8" style={{ borderColor: "#E5E7EB" }}>

          {/* ── STEP 1: Item Details ── */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Item Details</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Tell buyers exactly what you're selling.</p>
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Listing Title <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setErrors((er) => ({ ...er, title: "" })); }}
                  placeholder="e.g. Sony A7III Mirrorless Camera — Mint Condition"
                  className="w-full px-4 py-3 rounded-xl border outline-none transition-all text-sm"
                  style={{
                    borderColor: errors.title ? "#EF4444" : "#E5E7EB",
                    color: "#0B192C",
                    backgroundColor: "#FAFAFA",
                  }}
                  maxLength={80}
                />
                <div className="flex items-center justify-between mt-1">
                  {errors.title ? <span className="text-xs" style={{ color: "#EF4444" }}>{errors.title}</span> : <span />}
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>{title.length}/80</span>
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Category <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => { setCategory(e.target.value); setErrors((er) => ({ ...er, category: "" })); }}
                    className="w-full px-4 py-3 pr-10 rounded-xl border outline-none text-sm appearance-none"
                    style={{
                      borderColor: errors.category ? "#EF4444" : "#E5E7EB",
                      color: category ? "#0B192C" : "#9CA3AF",
                      backgroundColor: "#FAFAFA",
                    }}
                  >
                    <option value="">Select a category...</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: "#9CA3AF" }} />
                </div>
                {errors.category && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.category}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Description <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setErrors((er) => ({ ...er, description: "" })); }}
                  placeholder="Describe the item: its history, features, any defects, what's included in the box, etc."
                  rows={5}
                  className="w-full px-4 py-3 rounded-xl border outline-none text-sm resize-none"
                  style={{
                    borderColor: errors.description ? "#EF4444" : "#E5E7EB",
                    color: "#0B192C",
                    backgroundColor: "#FAFAFA",
                    lineHeight: 1.75,
                  }}
                  maxLength={1500}
                />
                <div className="flex items-center justify-between mt-1">
                  {errors.description ? <span className="text-xs" style={{ color: "#EF4444" }}>{errors.description}</span> : <span />}
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>{description.length}/1500</span>
                </div>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-sm mb-3" style={{ color: "#374151", fontWeight: 600 }}>
                  Item Condition <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {conditions.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => { setCondition(c.label); setErrors((er) => ({ ...er, condition: "" })); }}
                      className="flex flex-col items-start gap-1 px-4 py-3.5 rounded-xl border text-left transition-all"
                      style={{
                        borderColor: condition === c.label ? c.color : "#E5E7EB",
                        backgroundColor: condition === c.label ? `${c.color}12` : "#FAFAFA",
                      }}
                    >
                      <span className="text-lg">{c.icon}</span>
                      <span className="text-sm" style={{ color: "#0B192C", fontWeight: 700 }}>{c.label}</span>
                      <span className="text-xs" style={{ color: "#8896AB" }}>{c.desc}</span>
                    </button>
                  ))}
                </div>
                {errors.condition && <p className="text-xs mt-2" style={{ color: "#EF4444" }}>{errors.condition}</p>}
              </div>
            </div>
          )}

          {/* ── STEP 2: Photos ── */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Product Photos</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>
                  High-quality photos significantly increase bids. Upload up to 8 images.
                </p>
              </div>

              {/* Drag & Drop Zone */}
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className="relative rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all"
                style={{
                  borderColor: dragging ? "#3B82F6" : errors.images ? "#EF4444" : "#D1D5DB",
                  backgroundColor: dragging ? "rgba(59,130,246,0.04)" : "#FAFAFA",
                }}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageAdd(e.target.files)}
                />
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: dragging ? "rgba(59,130,246,0.1)" : "#F1F5F9" }}>
                  <Upload className="w-7 h-7" style={{ color: dragging ? "#3B82F6" : "#9CA3AF" }} />
                </div>
                <div className="text-sm mb-1" style={{ color: "#0B192C", fontWeight: 700 }}>
                  {dragging ? "Drop your images here" : "Drag & drop photos here"}
                </div>
                <div className="text-xs" style={{ color: "#9CA3AF" }}>
                  or <span style={{ color: "#3B82F6", fontWeight: 600 }}>browse files</span> · PNG, JPG, WEBP · Max 8 images
                </div>
                {images.length > 0 && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs" style={{ backgroundColor: "rgba(16,185,129,0.1)", color: "#10B981", fontWeight: 600 }}>
                    {images.length}/8
                  </div>
                )}
              </div>
              {errors.images && <p className="text-xs" style={{ color: "#EF4444" }}>{errors.images}</p>}

              {/* Preview Grid */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {images.map((img, i) => (
                    <div key={img.id} className="relative rounded-xl overflow-hidden group" style={{ paddingBottom: "100%", position: "relative" }}>
                      <img
                        src={img.preview}
                        alt={`Upload ${i + 1}`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {i === 0 && (
                        <div className="absolute bottom-0 left-0 right-0 py-1 text-center text-xs text-white" style={{ backgroundColor: "rgba(11,25,44,0.7)", fontWeight: 600 }}>
                          Cover
                        </div>
                      )}
                      <button
                        onClick={() => removeImage(img.id)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: "rgba(239,68,68,0.9)" }}
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Tips */}
              <div className="rounded-xl p-4 flex gap-3" style={{ backgroundColor: "rgba(59,130,246,0.06)", borderLeft: "3px solid #3B82F6" }}>
                <Info className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#3B82F6" }} />
                <div className="text-sm" style={{ color: "#374151", lineHeight: 1.7 }}>
                  <strong>Photo Tips:</strong> Use natural lighting, clean background, and shoot from multiple angles. First photo becomes the cover image.
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Pricing ── */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Pricing & Listing Type</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Choose how you want to sell your item.</p>
              </div>

              {/* Listing Type Toggle */}
              <div>
                <label className="block text-sm mb-3" style={{ color: "#374151", fontWeight: 600 }}>Listing Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: "fixed" as const, label: "Fixed Price", icon: Tag, desc: "Set a price, sell instantly." },
                    { key: "auction" as const, label: "Auction", icon: Gavel, desc: "Let buyers bid for the highest price." },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const isActive = listingType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setListingType(opt.key)}
                        className="flex flex-col items-start gap-2 px-5 py-4 rounded-xl border-2 text-left transition-all"
                        style={{
                          borderColor: isActive ? "#0B192C" : "#E5E7EB",
                          backgroundColor: isActive ? "rgba(11,25,44,0.05)" : "#FAFAFA",
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="w-5 h-5" style={{ color: isActive ? "#0B192C" : "#9CA3AF" }} />
                          <span className="text-sm" style={{ color: "#0B192C", fontWeight: 700 }}>{opt.label}</span>
                        </div>
                        <span className="text-xs" style={{ color: "#8896AB" }}>{opt.desc}</span>
                        {isActive && (
                          <div className="w-5 h-5 rounded-full flex items-center justify-center self-end" style={{ backgroundColor: "#0B192C" }}>
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fixed Price */}
              {listingType === "fixed" && (
                <div>
                  <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                    Sale Price (USD) <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#9CA3AF" }}>$</span>
                    <input
                      type="number"
                      value={fixedPrice}
                      onChange={(e) => { setFixedPrice(e.target.value); setErrors((er) => ({ ...er, fixedPrice: "" })); }}
                      placeholder="0.00"
                      className="w-full pl-8 pr-4 py-3 rounded-xl border outline-none text-sm"
                      style={{ borderColor: errors.fixedPrice ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                    />
                  </div>
                  {errors.fixedPrice && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.fixedPrice}</p>}
                </div>
              )}

              {/* Auction Fields */}
              {listingType === "auction" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                        Starting Bid (USD) <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#9CA3AF" }}>$</span>
                        <input
                          type="number"
                          value={startingBid}
                          onChange={(e) => { setStartingBid(e.target.value); setErrors((er) => ({ ...er, startingBid: "" })); }}
                          placeholder="0.00"
                          className="w-full pl-8 pr-4 py-3 rounded-xl border outline-none text-sm"
                          style={{ borderColor: errors.startingBid ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                        />
                      </div>
                      {errors.startingBid && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.startingBid}</p>}
                    </div>
                    <div>
                      <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                        Bid Increment (USD) <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#9CA3AF" }}>$</span>
                        <input
                          type="number"
                          value={bidIncrement}
                          onChange={(e) => { setBidIncrement(e.target.value); setErrors((er) => ({ ...er, bidIncrement: "" })); }}
                          placeholder="25"
                          className="w-full pl-8 pr-4 py-3 rounded-xl border outline-none text-sm"
                          style={{ borderColor: errors.bidIncrement ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                        />
                      </div>
                      {errors.bidIncrement && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.bidIncrement}</p>}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                      Auction End Date & Time <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#9CA3AF" }} />
                      <input
                        type="datetime-local"
                        value={auctionEndDate}
                        onChange={(e) => { setAuctionEndDate(e.target.value); setErrors((er) => ({ ...er, auctionEndDate: "" })); }}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-sm"
                        style={{ borderColor: errors.auctionEndDate ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                        min={new Date().toISOString().slice(0, 16)}
                      />
                    </div>
                    {errors.auctionEndDate && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.auctionEndDate}</p>}
                  </div>
                </div>
              )}

              {/* Escrow Opt-in */}
              <div
                className="flex items-start gap-4 p-5 rounded-xl border-2 cursor-pointer transition-all"
                style={{
                  borderColor: escrowOptIn ? "#10B981" : "#E5E7EB",
                  backgroundColor: escrowOptIn ? "rgba(16,185,129,0.05)" : "#FAFAFA",
                }}
                onClick={() => setEscrowOptIn(!escrowOptIn)}
              >
                <div
                  className="w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all"
                  style={{
                    borderColor: escrowOptIn ? "#10B981" : "#D1D5DB",
                    backgroundColor: escrowOptIn ? "#10B981" : "transparent",
                  }}
                >
                  {escrowOptIn && <Check className="w-3 h-3 text-white" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Shield className="w-4 h-4" style={{ color: "#10B981" }} />
                    <span className="text-sm" style={{ color: "#0B192C", fontWeight: 700 }}>Enable Mazadly Escrow (Recommended)</span>
                  </div>
                  <p className="text-sm" style={{ color: "#6B7280", lineHeight: 1.65 }}>
                    Buyers trust escrow-enabled listings more. Payment is held securely until the buyer confirms receipt. Listings with escrow get <strong style={{ color: "#10B981" }}>3× more bids</strong> on average.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: Review ── */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Review Your Listing</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Everything look good? Hit "Publish" to go live.</p>
              </div>

              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "#E5E7EB" }}>
                {/* Preview Image */}
                {images.length > 0 ? (
                  <img src={images[0].preview} alt="Cover" className="w-full object-cover" style={{ height: "200px" }} />
                ) : (
                  <div className="w-full flex items-center justify-center" style={{ height: "200px", backgroundColor: "#F1F5F9" }}>
                    <Image className="w-10 h-10" style={{ color: "#D1D5DB" }} />
                  </div>
                )}

                <div className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 style={{ color: "#0B192C", fontWeight: 700, fontSize: "1.1rem" }}>{title || "—"}</h3>
                    {condition && (
                      <span className="px-2.5 py-1 rounded-lg text-xs shrink-0" style={{ backgroundColor: "#F1F5F9", color: "#374151", fontWeight: 600 }}>
                        {condition}
                      </span>
                    )}
                  </div>

                  {category && (
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" style={{ color: "#8896AB" }} />
                      <span className="text-sm" style={{ color: "#8896AB" }}>{category}</span>
                    </div>
                  )}

                  {description && (
                    <p className="text-sm" style={{ color: "#6B7280", lineHeight: 1.7 }}>{description}</p>
                  )}

                  <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
                    <div>
                      <div className="text-xs mb-0.5" style={{ color: "#8896AB" }}>
                        {listingType === "fixed" ? "Sale Price" : "Starting Bid"}
                      </div>
                      <div style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>
                        ${(listingType === "fixed" ? fixedPrice : startingBid) || "0"}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="px-3 py-1 rounded-lg text-xs text-white" style={{ backgroundColor: listingType === "auction" ? "#F59E0B" : "#10B981", fontWeight: 700 }}>
                        {listingType === "auction" ? "🔨 Auction" : "🏷️ Fixed Price"}
                      </span>
                      {escrowOptIn && (
                        <span className="flex items-center gap-1 text-xs" style={{ color: "#10B981" }}>
                          <Shield className="w-3 h-3" /> Escrow Enabled
                        </span>
                      )}
                    </div>
                  </div>

                  {listingType === "auction" && auctionEndDate && (
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: "#8896AB" }}>
                      <Calendar className="w-3.5 h-3.5" />
                      Ends: {new Date(auctionEndDate).toLocaleString()}
                    </div>
                  )}

                  {images.length > 1 && (
                    <div className="flex gap-2">
                      {images.slice(1, 5).map((img) => (
                        <img key={img.id} src={img.preview} alt="" className="w-12 h-12 rounded-lg object-cover" />
                      ))}
                      {images.length > 5 && (
                        <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xs" style={{ backgroundColor: "#F1F5F9", color: "#6B7280", fontWeight: 700 }}>
                          +{images.length - 5}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl p-4 flex gap-3" style={{ backgroundColor: "rgba(245,158,11,0.06)", borderLeft: "3px solid #F59E0B" }}>
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#F59E0B" }} />
                <p className="text-sm" style={{ color: "#374151", lineHeight: 1.65 }}>
                  By publishing, you confirm the item is accurately described, you own it, and you agree to Mazadly's <span style={{ color: "#3B82F6" }}>Seller Terms</span>.
                </p>
              </div>
            </div>
          )}

          {/* Submit Error */}
          {submitError && (
            <div className="mt-6 px-4 py-3 rounded-xl text-sm flex items-center gap-2" style={{ backgroundColor: "#FEF2F2", color: "#DC2626" }}>
              <AlertCircle className="w-4 h-4 shrink-0" />
              {submitError}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t" style={{ borderColor: "#F3F4F6" }}>
            <button
              onClick={step === 1 ? () => navigate("/") : handleBack}
              className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm border transition-colors hover:bg-gray-50"
              style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}
            >
              <ArrowLeft className="w-4 h-4" />
              {step === 1 ? "Cancel" : "Back"}
            </button>

            {step < 4 ? (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm text-white transition-all hover:opacity-90"
                style={{ backgroundColor: "#0B192C", fontWeight: 700 }}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-8 py-3 rounded-xl text-sm transition-all hover:opacity-90 disabled:opacity-70"
                style={{ backgroundColor: "#10B981", color: "#ffffff", fontWeight: 700 }}
              >
                <Check className="w-4 h-4" />
                {isSubmitting ? "Publishing..." : "Publish Listing"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
