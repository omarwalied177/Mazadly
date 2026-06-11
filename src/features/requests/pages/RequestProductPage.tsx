import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../shared/context/AuthContext";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Eye,
  FileImage,
  Globe,
  Info,
  Lock,
  Search,
  ShieldCheck,
  Tag,
  X,
  Zap,
} from "lucide-react";
import { createRequest } from "../../../shared/api/requests";
import { fileToDataUrl } from "../../../shared/lib/files";

const categories = [
  "Electronics", "Fashion & Apparel", "Collectibles", "Jewelry & Watches",
  "Art & Antiques", "Vehicles", "Sports & Outdoors", "Musical Instruments",
  "Books & Media", "Home & Garden", "Toys & Games", "Other",
];

const urgencyOptions = [
  { key: "flexible", label: "Flexible", desc: "No rush, happy to wait.", icon: "🌿", color: "#10B981" },
  { key: "week", label: "Within a Week", desc: "Prefer to close this soon.", icon: "📅", color: "#3B82F6" },
  { key: "days", label: "Within 48 Hours", desc: "Fairly urgent need.", icon: "⚡", color: "#F59E0B" },
  { key: "today", label: "Today / ASAP", desc: "Need it right now!", icon: "🚨", color: "#EF4444" },
];

const steps = [
  { id: 1, label: "What You Need", icon: Search },
  { id: 2, label: "Budget & Urgency", icon: Tag },
  { id: 3, label: "Reference & Visibility", icon: Eye },
  { id: 4, label: "Review", icon: BadgeCheck },
];

type UploadedImage = { file: File; preview: string; id: string };

export function RequestProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [requestTitle, setRequestTitle] = useState("");
  const [category, setCategory] = useState("");
  const [specs, setSpecs] = useState("");

  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [urgency, setUrgency] = useState("");

  const [referenceImage, setReferenceImage] = useState<UploadedImage | null>(null);
  const [dragging, setDragging] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "verified">("public");
  const fileRef = useRef<HTMLInputElement>(null);
  

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateStep = () => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!requestTitle.trim()) newErrors.requestTitle = "Please describe what you're looking for.";
      if (!category) newErrors.category = "Please select a category.";
      if (specs.trim().length < 15) newErrors.specs = "Please add at least 15 characters of detail.";
    }
    if (step === 2) {
      if (!minBudget) newErrors.minBudget = "Enter a minimum budget.";
      if (!maxBudget) newErrors.maxBudget = "Enter a maximum budget.";
      if (minBudget && maxBudget && Number(minBudget) >= Number(maxBudget)) {
        newErrors.maxBudget = "Max budget must be greater than min.";
      }
      if (!urgency) newErrors.urgency = "Please select an urgency level.";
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

  const handleImageDrop = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setReferenceImage({
      file,
      preview: URL.createObjectURL(file),
      id: Math.random().toString(36).slice(2),
    });
  };

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageDrop(file);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        title: requestTitle,
        category,
        specs,
        minBudget: Number(minBudget),
        maxBudget: Number(maxBudget),
        currency,
        urgency,
        visibility,
      };

      if (referenceImage) {
        payload.referenceImage = await fileToDataUrl(referenceImage.file);
      }

      await createRequest(payload, user!.token);
      setSubmitted(true);
    } catch (error) {
      console.error("Error posting request:", error);
      setSubmitError(error instanceof Error ? error.message : "Failed to post request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedUrgency = urgencyOptions.find((u) => u.key === urgency);

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#F8FAFC" }}>
        <div className="max-w-md w-full text-center bg-white rounded-3xl p-12 border" style={{ borderColor: "#E5E7EB" }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: "rgba(59,130,246,0.1)" }}>
            <Search className="w-10 h-10" style={{ color: "#3B82F6" }} />
          </div>
          <h2 className="mb-3" style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.75rem" }}>Request Posted!</h2>
          <p className="mb-2" style={{ color: "#8896AB", lineHeight: 1.75 }}>
            Your request for <strong style={{ color: "#0B192C" }}>"{requestTitle}"</strong> is now live. Sellers can see it and start sending you offers.
          </p>
          <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mb-6 text-sm" style={{ backgroundColor: "rgba(16,185,129,0.1)", color: "#10B981", fontWeight: 600 }}>
            <Zap className="w-3.5 h-3.5" />
            You'll be notified when sellers respond.
          </div>
          <div className="flex flex-col gap-3">
            <button
              onClick={() => navigate("/")}
              className="w-full py-3.5 rounded-xl text-sm text-white transition-all hover:opacity-90"
              style={{ backgroundColor: "#0B192C", fontWeight: 700 }}
            >
              Back to Marketplace
            </button>
            <button
              onClick={() => { setSubmitted(false); setStep(1); setRequestTitle(""); setCategory(""); setSpecs(""); setMinBudget(""); setMaxBudget(""); setUrgency(""); setReferenceImage(null); setVisibility("public"); }}
              className="w-full py-3.5 rounded-xl text-sm border transition-all hover:bg-gray-50"
              style={{ borderColor: "#E5E7EB", color: "#374151", fontWeight: 600 }}
            >
              Post Another Request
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
            <div className="flex items-center gap-2 mb-0.5">
              <div className="px-2.5 py-1 rounded-lg text-xs" style={{ backgroundColor: "rgba(59,130,246,0.1)", color: "#3B82F6", fontWeight: 700 }}>
                ✨ Request System
              </div>
            </div>
            <h1 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.5rem" }}>Request a Product</h1>
            <p className="text-sm mt-0.5" style={{ color: "#8896AB" }}>
              Post what you need — let sellers come to you with offers.
            </p>
          </div>
        </div>
      </div>

      {/* How it works mini banner */}
      <div style={{ backgroundColor: "rgba(59,130,246,0.05)", borderBottom: "1px solid rgba(59,130,246,0.1)" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-6 overflow-x-auto">
          {["You describe what you need", "Sellers send offers", "You pick the best one", "Escrow protects the deal"].map((step, i) => (
            <div key={step} className="flex items-center gap-2 shrink-0">
              <div className="w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0" style={{ backgroundColor: "#3B82F6", fontSize: "0.6rem", fontWeight: 800 }}>
                {i + 1}
              </div>
              <span className="text-xs whitespace-nowrap" style={{ color: "#374151", fontWeight: 500 }}>{step}</span>
              {i < 3 && <ArrowRight className="w-3 h-3 shrink-0" style={{ color: "#CBD5E1" }} />}
            </div>
          ))}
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
                      borderColor: isCompleted || isActive ? "#3B82F6" : "#D1D5DB",
                      backgroundColor: isCompleted ? "#3B82F6" : isActive ? "rgba(59,130,246,0.08)" : "#fff",
                    }}
                  >
                    {isCompleted ? <Check className="w-5 h-5 text-white" /> : <Icon className="w-4 h-4" style={{ color: isActive ? "#3B82F6" : "#9CA3AF" }} />}
                  </div>
                  <span className="text-xs mt-1.5 text-center hidden sm:block" style={{ color: isActive ? "#3B82F6" : "#9CA3AF", fontWeight: isActive ? 700 : 400 }}>
                    {s.label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className="flex-1 h-0.5 mt-0 sm:-mt-5 mx-2" style={{ backgroundColor: step > s.id ? "#3B82F6" : "#E5E7EB" }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-2xl border p-8" style={{ borderColor: "#E5E7EB" }}>

          {/* ── STEP 1: What You Need ── */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>What are you looking for?</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Be as specific as possible — detailed requests attract better offers.</p>
              </div>

              {/* Request Title */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Item / Product Name <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <input
                  type="text"
                  value={requestTitle}
                  onChange={(e) => { setRequestTitle(e.target.value); setErrors((er) => ({ ...er, requestTitle: "" })); }}
                  placeholder='e.g. "Sony A7III Mirrorless Camera" or "Nike Air Jordan 1 Chicago Size 10"'
                  className="w-full px-4 py-3 rounded-xl border outline-none text-sm"
                  style={{ borderColor: errors.requestTitle ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                  maxLength={100}
                />
                {errors.requestTitle && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.requestTitle}</p>}
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Category <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => { setCategory(cat); setErrors((er) => ({ ...er, category: "" })); }}
                      className="px-3 py-2.5 rounded-xl border text-xs text-left transition-all"
                      style={{
                        borderColor: category === cat ? "#3B82F6" : "#E5E7EB",
                        backgroundColor: category === cat ? "rgba(59,130,246,0.08)" : "#FAFAFA",
                        color: category === cat ? "#1D4ED8" : "#6B7280",
                        fontWeight: category === cat ? 700 : 400,
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                {errors.category && <p className="text-xs mt-2" style={{ color: "#EF4444" }}>{errors.category}</p>}
              </div>

              {/* Detailed Specs */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Detailed Specifications <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <textarea
                  value={specs}
                  onChange={(e) => { setSpecs(e.target.value); setErrors((er) => ({ ...er, specs: "" })); }}
                  placeholder="Describe exactly what you need:&#10;• Specific model, version, or variant&#10;• Preferred condition (new, used, etc.)&#10;• Color, size, or compatibility requirements&#10;• Any must-have accessories or extras"
                  rows={6}
                  className="w-full px-4 py-3 rounded-xl border outline-none text-sm resize-none"
                  style={{ borderColor: errors.specs ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA", lineHeight: 1.75 }}
                  maxLength={1000}
                />
                <div className="flex items-center justify-between mt-1">
                  {errors.specs ? <span className="text-xs" style={{ color: "#EF4444" }}>{errors.specs}</span> : <span />}
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>{specs.length}/1000</span>
                </div>
              </div>

              {/* Tip */}
              <div className="rounded-xl p-4 flex gap-3" style={{ backgroundColor: "rgba(59,130,246,0.06)", borderLeft: "3px solid #3B82F6" }}>
                <Info className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#3B82F6" }} />
                <p className="text-sm" style={{ color: "#374151", lineHeight: 1.65 }}>
                  <strong>Pro tip:</strong> Requests with model numbers, condition preferences, and specific features receive <strong style={{ color: "#3B82F6" }}>4× more offers</strong> than vague ones.
                </p>
              </div>
            </div>
          )}

          {/* ── STEP 2: Budget & Urgency ── */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Budget & Urgency</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Let sellers know how much you're willing to pay and how fast you need it.</p>
              </div>

              {/* Budget Range */}
              <div>
                <label className="block text-sm mb-3" style={{ color: "#374151", fontWeight: 600 }}>
                  Budget Range <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <div className="flex items-center gap-3">
                  {/* Currency */}
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="px-3 py-3 rounded-xl border outline-none text-sm"
                    style={{ borderColor: "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA", fontWeight: 600 }}
                  >
                    {["USD", "EUR", "GBP", "AED", "SAR", "EGP"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  <div className="flex-1">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#9CA3AF" }}>Min</span>
                      <input
                        type="number"
                        value={minBudget}
                        onChange={(e) => { setMinBudget(e.target.value); setErrors((er) => ({ ...er, minBudget: "" })); }}
                        placeholder="0"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-sm"
                        style={{ borderColor: errors.minBudget ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                      />
                    </div>
                    {errors.minBudget && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.minBudget}</p>}
                  </div>

                  <span className="text-sm" style={{ color: "#9CA3AF" }}>—</span>

                  <div className="flex-1">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: "#9CA3AF" }}>Max</span>
                      <input
                        type="number"
                        value={maxBudget}
                        onChange={(e) => { setMaxBudget(e.target.value); setErrors((er) => ({ ...er, maxBudget: "" })); }}
                        placeholder="0"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border outline-none text-sm"
                        style={{ borderColor: errors.maxBudget ? "#EF4444" : "#E5E7EB", color: "#0B192C", backgroundColor: "#FAFAFA" }}
                      />
                    </div>
                    {errors.maxBudget && <p className="text-xs mt-1" style={{ color: "#EF4444" }}>{errors.maxBudget}</p>}
                  </div>
                </div>

                {/* Budget Preview */}
                {minBudget && maxBudget && Number(minBudget) < Number(maxBudget) && (
                  <div className="mt-3 px-4 py-2.5 rounded-xl flex items-center gap-2" style={{ backgroundColor: "rgba(16,185,129,0.08)" }}>
                    <Check className="w-4 h-4" style={{ color: "#10B981" }} />
                    <span className="text-sm" style={{ color: "#10B981", fontWeight: 600 }}>
                      Budget: {currency} {Number(minBudget).toLocaleString()} – {Number(maxBudget).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Urgency */}
              <div>
                <label className="block text-sm mb-3" style={{ color: "#374151", fontWeight: 600 }}>
                  Urgency Level <span style={{ color: "#EF4444" }}>*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {urgencyOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => { setUrgency(opt.key); setErrors((er) => ({ ...er, urgency: "" })); }}
                      className="flex items-start gap-3 px-4 py-4 rounded-xl border-2 text-left transition-all"
                      style={{
                        borderColor: urgency === opt.key ? opt.color : "#E5E7EB",
                        backgroundColor: urgency === opt.key ? `${opt.color}10` : "#FAFAFA",
                      }}
                    >
                      <span className="text-2xl">{opt.icon}</span>
                      <div className="flex-1">
                        <div className="text-sm mb-0.5" style={{ color: "#0B192C", fontWeight: 700 }}>{opt.label}</div>
                        <div className="text-xs" style={{ color: "#8896AB" }}>{opt.desc}</div>
                      </div>
                      {urgency === opt.key && (
                        <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: opt.color }}>
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                {errors.urgency && <p className="text-xs mt-2" style={{ color: "#EF4444" }}>{errors.urgency}</p>}
              </div>
            </div>
          )}

          {/* ── STEP 3: Reference & Visibility ── */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Reference Image & Visibility</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>
                  Attach a reference photo and decide who can see your request.
                </p>
              </div>

              {/* Reference Image Upload */}
              <div>
                <label className="block text-sm mb-1.5" style={{ color: "#374151", fontWeight: 600 }}>
                  Reference Image <span className="text-xs" style={{ color: "#9CA3AF", fontWeight: 400 }}>(Optional — helps sellers understand exactly what you mean)</span>
                </label>

                {!referenceImage ? (
                  <div
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={() => fileRef.current?.click()}
                    className="rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all"
                    style={{
                      borderColor: dragging ? "#3B82F6" : "#D1D5DB",
                      backgroundColor: dragging ? "rgba(59,130,246,0.04)" : "#FAFAFA",
                    }}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageDrop(f); }}
                    />
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: "#F1F5F9" }}>
                      <FileImage className="w-7 h-7" style={{ color: "#9CA3AF" }} />
                    </div>
                    <div className="text-sm mb-1" style={{ color: "#0B192C", fontWeight: 700 }}>
                      Upload a reference photo
                    </div>
                    <div className="text-xs" style={{ color: "#9CA3AF" }}>
                      Drag & drop or <span style={{ color: "#3B82F6", fontWeight: 600 }}>browse</span> · Any image format
                    </div>
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border" style={{ borderColor: "#E5E7EB" }}>
                    <img src={referenceImage.preview} alt="Reference" className="w-full object-cover" style={{ maxHeight: "280px" }} />
                    <button
                      onClick={() => setReferenceImage(null)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-white transition-colors"
                      style={{ backgroundColor: "rgba(239,68,68,0.9)" }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg text-xs text-white" style={{ backgroundColor: "rgba(0,0,0,0.6)" }}>
                      Reference Photo
                    </div>
                  </div>
                )}
              </div>

              {/* Visibility Toggle */}
              <div>
                <label className="block text-sm mb-3" style={{ color: "#374151", fontWeight: 600 }}>
                  Request Visibility
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: "public" as const,
                      icon: Globe,
                      iconColor: "#3B82F6",
                      label: "Public",
                      desc: "Any seller on Mazadly can see your request and send an offer. Maximum exposure.",
                      badge: "Recommended",
                      badgeBg: "rgba(59,130,246,0.1)",
                      badgeColor: "#3B82F6",
                    },
                    {
                      key: "verified" as const,
                      icon: ShieldCheck,
                      iconColor: "#10B981",
                      label: "Verified Sellers Only",
                      desc: "Only ID-verified sellers with a 4.5+ star rating can see and respond. Higher quality offers.",
                      badge: "Safer",
                      badgeBg: "rgba(16,185,129,0.1)",
                      badgeColor: "#10B981",
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const isActive = visibility === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setVisibility(opt.key)}
                        className="flex flex-col gap-3 p-5 rounded-xl border-2 text-left transition-all"
                        style={{
                          borderColor: isActive ? opt.iconColor : "#E5E7EB",
                          backgroundColor: isActive ? `${opt.iconColor}08` : "#FAFAFA",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Icon className="w-5 h-5" style={{ color: opt.iconColor }} />
                            <span className="text-sm" style={{ color: "#0B192C", fontWeight: 700 }}>{opt.label}</span>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded-md" style={{ backgroundColor: opt.badgeBg, color: opt.badgeColor, fontWeight: 600 }}>
                            {opt.badge}
                          </span>
                        </div>
                        <p className="text-xs" style={{ color: "#6B7280", lineHeight: 1.7 }}>{opt.desc}</p>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all"
                            style={{
                              borderColor: isActive ? opt.iconColor : "#D1D5DB",
                              backgroundColor: isActive ? opt.iconColor : "transparent",
                            }}
                          >
                            {isActive && <Check className="w-2.5 h-2.5 text-white" />}
                          </div>
                          <span className="text-xs" style={{ color: isActive ? opt.iconColor : "#9CA3AF", fontWeight: 600 }}>
                            {isActive ? "Selected" : "Select"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Privacy Note */}
              <div className="rounded-xl p-4 flex gap-3" style={{ backgroundColor: "rgba(11,25,44,0.04)", borderLeft: "3px solid #8896AB" }}>
                <Lock className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#8896AB" }} />
                <p className="text-sm" style={{ color: "#6B7280", lineHeight: 1.65 }}>
                  Your personal contact information is <strong>never shared</strong> with sellers. All communication happens through Mazadly's secure messaging system.
                </p>
              </div>
            </div>
          )}

          {/* ── STEP 4: Review ── */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 style={{ color: "#0B192C", fontWeight: 800, fontSize: "1.25rem" }}>Review Your Request</h2>
                <p className="text-sm mt-1" style={{ color: "#8896AB" }}>Double-check everything before posting.</p>
              </div>

              <div className="rounded-2xl border overflow-hidden" style={{ borderColor: "#E5E7EB" }}>
                {/* Reference image or placeholder */}
                {referenceImage ? (
                  <img src={referenceImage.preview} alt="Reference" className="w-full object-cover" style={{ height: "160px" }} />
                ) : (
                  <div className="w-full flex items-center justify-center" style={{ height: "80px", backgroundColor: "rgba(59,130,246,0.06)" }}>
                    <Search className="w-8 h-8" style={{ color: "#93C5FD" }} />
                  </div>
                )}

                <div className="p-6 space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs mb-1" style={{ color: "#8896AB" }}>{category}</div>
                      <h3 style={{ color: "#0B192C", fontWeight: 700, fontSize: "1.1rem" }}>🔍 {requestTitle}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {selectedUrgency && (
                        <span className="text-xs px-2.5 py-1 rounded-lg" style={{ backgroundColor: `${selectedUrgency.color}15`, color: selectedUrgency.color, fontWeight: 700 }}>
                          {selectedUrgency.icon} {selectedUrgency.label}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs" style={{ color: visibility === "public" ? "#3B82F6" : "#10B981", fontWeight: 600 }}>
                        {visibility === "public" ? <Globe className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                        {visibility === "public" ? "Public" : "Verified Only"}
                      </span>
                    </div>
                  </div>

                  {/* Specs */}
                  <p className="text-sm" style={{ color: "#6B7280", lineHeight: 1.7 }}>{specs}</p>

                  {/* Budget */}
                  <div className="flex items-center gap-2 py-3 px-4 rounded-xl" style={{ backgroundColor: "#F8FAFC" }}>
                    <Tag className="w-4 h-4" style={{ color: "#10B981" }} />
                    <span className="text-sm" style={{ color: "#10B981", fontWeight: 700 }}>
                      Budget: {currency} {Number(minBudget).toLocaleString()} – {Number(maxBudget).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl p-4 flex gap-3" style={{ backgroundColor: "rgba(245,158,11,0.06)", borderLeft: "3px solid #F59E0B" }}>
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#F59E0B" }} />
                <p className="text-sm" style={{ color: "#374151", lineHeight: 1.65 }}>
                  By posting, you confirm this is a genuine purchase request. Abusing the request system violates Mazadly's <span style={{ color: "#3B82F6" }}>Buyer Terms</span>.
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

          {/* Navigation */}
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
                style={{ backgroundColor: "#3B82F6", fontWeight: 700 }}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-8 py-3 rounded-xl text-sm transition-all hover:opacity-90 disabled:opacity-70"
                style={{ backgroundColor: "#3B82F6", color: "#ffffff", fontWeight: 700 }}
              >
                <Search className="w-4 h-4" />
                {isSubmitting ? "Posting..." : "Post Request"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
