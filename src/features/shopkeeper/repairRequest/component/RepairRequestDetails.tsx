/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Image from "next/image";
import { format } from "date-fns";
import {
  Loader2,
  Smartphone,
  User,
  Mail,
  X,
  XCircle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  MessageSquare,
  Phone,
  ImagePlus,
  Info,
  Calendar,
  Shield,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Tag,
  Wrench,
  Building2,
  MapPin,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  useAddRepairRequestNote,
  useRepairRequestDetails,
  useUpdateRepairRequestStatusByShopkeeper,
  useUpdateResentRepairQuoteStatus,
  useUpdateRepairRequestDetails,
  useUploadRepairRequestPhotos,
} from "@/features/customer/repairRequest/hooks/useRepairRequest";
import { revealRepairDevicePasscode } from "@/features/customer/repairRequest/api/repair-request.api";
import {
  colourHexFor,
  issueCategoryFromRaw,
  issuePriceFromRaw,
  issueProblemsFromRaw,
  resolveCanonicalBarcode,
} from "@/features/customer/repairRequest/utils/repairConstants";
import {
  PatternGrid,
  parsePatternNodes,
} from "@/features/customer/repairRequest/component/RepairPasscodeField";
import { RepairIssueEditorModal } from "./RepairIssueEditorModal";
import { RepairJobLabelModal } from "./RepairJobLabelModal";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/useCurrency";
import RepairOfferModal from "@/features/customer/repairHistory/component/RepairOfferModal";
import jsPDF from "jspdf";
import QRCode from "qrcode";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import axios from "axios";
import { useSession } from "next-auth/react";
import { useMyProfile } from "../../settings/hooks/useSettings";
import { RepairRequestFormModal } from "@/features/customer/repairRequest/component/RepairRequestFormModal";
import UnableToRepairModal from "./UnableToRepairModal";
import { RepairJobPartsSection } from "@/features/shopkeeper/repairParts/component/RepairJobPartsSection";

const timelineSteps = [
  {
    id: "order_booked",
    label: "Order Booked",
    description: "Your order has been successfully created",
    statuses: ["inProgress"],
  },
  {
    id: "order_assigned",
    label: "Order Assigned",
    description: "A technician has been assigned",
    statuses: ["order-assigned"],
  },
  {
    id: "reassigned",
    label: "Reassigned",
    description: "The repair has been reassigned for another issue",
    statuses: ["reassigned"],
  },
  {
    id: "diagnosing",
    label: "Diagnosing Started",
    description: "Technician is diagnosing the issue",
    statuses: ["diagnosing"],
  },
  {
    id: "quote_sent",
    label: "Quote Sent",
    description: "A quote has been sent for the repair",
    statuses: ["quote_sent"],
  },
  {
    id: "repairing",
    label: "Repairing Started",
    description: "Device is being repaired",
    statuses: ["start-work"],
  },
  {
    id: "waiting_parts",
    label: "Waiting for Parts",
    description: "Repair is paused until parts arrive",
    statuses: ["waiting-for-parts"],
  },
  {
    id: "completed",
    label: "Repair Complete",
    description: "Repair has been successfully completed",
    statuses: ["completed"],
  },
];

export default function RepairRequestDetails({ id }: { id: string }) {
  const { data: detailsData, isLoading, refetch } = useRepairRequestDetails(id);
  const updateStatus = useUpdateRepairRequestStatusByShopkeeper();
  const session = useSession();
  const { data: profileData } = useMyProfile();
  const { formatCurrency } = useCurrency();
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [showUnableToRepairModal, setShowUnableToRepairModal] = useState(false);
  const updateResentQuote = useUpdateResentRepairQuoteStatus();
  const addRepairNote = useAddRepairRequestNote();
  const updateRepairDetails = useUpdateRepairRequestDetails();
  const uploadRepairPhotos = useUploadRepairRequestPhotos();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState("");
  const [photoStage, setPhotoStage] = useState<"booking" | "completion">("completion");
  const [showIssueEditorModal, setShowIssueEditorModal] = useState(false);
  const [showLabelModal, setShowLabelModal] = useState(false);
  const [passcodeVisible, setPasscodeVisible] = useState(false);
  const [revealingPasscode, setRevealingPasscode] = useState(false);
  const [revealedPasscode, setRevealedPasscode] = useState<{
    type: string;
    value: string;
  } | null>(null);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const [staffPinInput, setStaffPinInput] = useState("");
  const [detailsTab, setDetailsTab] = useState<
    "overview" | "issues" | "parts" | "photos" | "history"
  >("overview");
  const token = session.data?.accessToken;

  const [lightbox, setLightbox] = useState<{
    urls: string[];
    index: number;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-[80vh] bg-background items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  const request = detailsData?.data;

  if (!request) {
    return (
      <div className="flex h-[80vh] items-center justify-center font-bold text-lg text-muted-foreground">
        Repair request not found.
      </div>
    );
  }

  const generateInvoicePDF = async () => {
    if (!request) return;

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [100, 220],
    });

    const shopkeeper = profileData?.data;
    const shopName = shopkeeper?.shopName || "Repair Shop";
    const shopOwner = [shopkeeper?.firstName, shopkeeper?.lastName]
      .filter(Boolean)
      .join(" ");
    const receiptDate = new Date();
    const orderId = resolveCanonicalBarcode(request as unknown as Record<string, any>);
    const price = Number(request.price || 0);
    const qrLink = `${window.location.origin}/my-invoice/${request._id}`;
    const qrDataUrl = await QRCode.toDataURL(qrLink, {
      width: 700,
      margin: 1,
      color: { dark: "#000000", light: "#ffffff" },
    });

    // Receipt background
    doc.setFillColor(7, 29, 40);
    doc.rect(0, 0, 100, 220, "F");

    // Verified icon
    doc.setFillColor(13, 62, 69);
    doc.circle(50, 14, 7, "F");
    doc.setFillColor(52, 211, 153);
    doc.circle(50, 14, 3.5, "F");
    doc.setDrawColor(7, 73, 65);
    doc.setLineWidth(0.8);
    doc.line(48.2, 14, 49.5, 15.3);
    doc.line(49.5, 15.3, 52.2, 12.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text("Receipt Verified", 50, 28, { align: "center" });

    doc.setDrawColor(31, 54, 64);
    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.line(10, 35, 90, 35);

    const issuesText = issues
      .map((iss: any) => {
        const c = issueCategoryFromRaw(iss);
        const probs = issueProblemsFromRaw(iss).join(", ");
        return probs ? `${c} (${probs})` : c;
      })
      .join("; ");
    const bookingCnt = evidencePhotos.filter(
      (p: any) => p?.photoType !== "completion" && !String(p?.usedFor || "").toLowerCase().includes("completion"),
    ).length;
    const completionCnt = evidencePhotos.length - bookingCnt;

    const rows: Array<[string, string]> = [
      ["Order ID", `#${orderId}`],
      ["Date", format(receiptDate, "MMM dd, yyyy")],
      ["Time", format(receiptDate, "hh:mm a")],
      ["Shop Name", shopName],
      ["Device", request.modelName || request.deviceModel || "Repair Device"],
      ["Condition", request.condition || "Not specified"],
      ["Colour", request.colour || "Not specified"],
      ...(request.IMEINumber ? [["IMEI", request.IMEINumber] as [string, string]] : []),
      ...(request.serialNumber ? [["Serial", request.serialNumber] as [string, string]] : []),
      ["Issues", issuesText || request.description || "N/A"],
      ["Photos", `Booking (${bookingCnt}) / Completion (${completionCnt})`],
      ["Shop Owner", shopOwner || "N/A"],
      ["Address", shopkeeper?.shopAddress || "N/A"],
      ["Email", shopkeeper?.email || "N/A"],
      ["Phone", shopkeeper?.phone || shopkeeper?.whatsappNumber || "N/A"],
      ["Price", price > 0 ? formatCurrency(price) : "Price TBC"],
    ];

    let rowY = 44;
    rows.forEach(([label, value]) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text(label, 10, rowY);

      doc.setFontSize(7.5);
      doc.setTextColor(241, 245, 249);
      const valueLines = doc.splitTextToSize(value, 55);
      doc.text(valueLines, 90, rowY, { align: "right" });
      rowY += Math.max(7.5, valueLines.length * 3.5 + 3);
    });

    doc.setLineDashPattern([1.2, 1.2], 0);
    doc.setDrawColor(31, 54, 64);
    doc.line(10, rowY - 2, 90, rowY - 2);

    // Large verification QR code
    const qrY = rowY + 4;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(7, qrY, 86, 82, 3, 3, "F");
    doc.addImage(qrDataUrl, "PNG", 12, qrY + 3, 76, 76);

    doc.save(`Receipt_${request.deviceModel}_${orderId}.pdf`);
  };

  const currentStatus = request?.status;
  const isUnableToRepair = currentStatus === "unable-to-repair";

  const currentStepIndex = timelineSteps.findIndex((step) =>
    step.statuses.includes(currentStatus),
  );

  const isCompletedStatus = currentStatus === "completed";

  const handleStatusUpdate = (status: string) => {
    updateStatus.mutate({ id, status });
  };

  const handleImageUpload = async () => {
    if (!selectedImage) return;

    try {
      await uploadRepairPhotos.mutateAsync({
        id,
        photoType: photoStage,
        usedFor:
          photoStage === "completion"
            ? uploadNote.trim() || "Repair completion & invoice proof"
            : uploadNote.trim() || "Device intake & booking condition",
        images: [selectedImage],
      });

      setSelectedImage(null);
      setImagePreview(null);
      setUploadNote("");
      await refetch();
    } catch (error) {
      console.error("Error uploading image:", error);
    }
  };

  const handleTogglePasscodeReveal = async (pinOverride?: string) => {
    if (revealingPasscode) return;
    if (passcodeVisible && revealedPasscode && !pinOverride) {
      setPasscodeVisible(false);
      return;
    }
    if (revealedPasscode && !pinOverride) {
      setPasscodeVisible(true);
      return;
    }
    setRevealingPasscode(true);
    try {
      const res = await revealRepairDevicePasscode({
        id,
        staffPin: pinOverride,
      });
      if (res?.data) {
        setRevealedPasscode({
          type: res.data.type || "pin",
          value: res.data.value || "",
        });
        setPasscodeVisible(true);
        setShowPinDialog(false);
        setStaffPinInput("");
        await refetch();
      }
    } catch (error: any) {
      if (error?.response?.status === 403 && !pinOverride) {
        setShowPinDialog(true);
      } else {
        toast.error(
          error?.response?.data?.message ||
            "Authorised technician verification required to reveal passcode",
        );
      }
    } finally {
      setRevealingPasscode(false);
    }
  };

  const handleSaveDiagnosisIssues = async (
    updatedIssues: Array<Record<string, any>>,
    totalPrice: number,
    summaryDescription: string,
  ) => {
    try {
      await updateRepairDetails.mutateAsync({
        id,
        payload: {
          issues: updatedIssues,
          price: totalPrice,
          ...(summaryDescription ? { description: summaryDescription } : {}),
        },
      });
      setShowIssueEditorModal(false);
      await refetch();
    } catch {
      // handled by mutation
    }
  };

  const handleGenerateTechnicianFeedback = async () => {
    setIsGeneratingFeedback(true);

    try {
      const baseURL =
        process.env.NEXT_PUBLIC_API_URL || "http://187.77.187.56:4897";
      const response = await axios.post(
        `${baseURL}/repair-requests/technician-feedback/${id}`,
        {}, // request body
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (response.data.success) {
        await refetch();
      }
    } catch (error: any) {
      console.error(
        "Error generating technician feedback:",
        error?.response?.data || error,
      );
    } finally {
      setIsGeneratingFeedback(false);
    }
  };

  const issues =
    request.issues && request.issues.length > 0
      ? request.issues
      : [
          {
            category: request.category || "Screen / Display",
            problems: [request.description || "General diagnostic required"],
            estimatedTime: "1–2 Hours",
            estimatedPrice: Number(request.price ?? 0),
          },
        ];

  const evidencePhotos =
    request.evidencePhotos && request.evidencePhotos.length > 0
      ? request.evidencePhotos
      : (request.images || []).map((img: any) => ({
          url: typeof img === "string" ? img : img.url,
          photoType: "booking",
          usedFor: "Booking intake photo",
          uploadedAt: request.createdAt,
          autoDeleteAt: new Date(
            new Date(request.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000,
          ).toISOString(),
        }));

  const historyEvents =
    request.history && request.history.length > 0
      ? request.history
      : [
          {
            event: "Request Booked",
            description: "By: Shopkeeper",
            createdAt: format(
              new Date(request.createdAt),
              "dd MMM yyyy, hh:mm a",
            ),
          },
          {
            event: "In Progress",
            description: `Assigned to: ${request.technician || "Unassigned"}`,
            createdAt: format(
              new Date(request.createdAt),
              "dd MMM yyyy, hh:mm a",
            ),
          },
          {
            event: "Issue Added",
            description: `${issueCategoryFromRaw(issues[0] || {})} - Diagnosed`,
            createdAt: format(
              new Date(request.createdAt),
              "dd MMM yyyy, hh:mm a",
            ),
          },
        ];

  return (
    <>
      <div className="px-4 py-8 md:px-8 lg:px-10 font-poppins min-h-screen bg-background">
        <div className="mx-auto max-w-[1400px] space-y-6">
          {/* Top Device Header Card matching Image 3 & 4 */}
          <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-surface border border-border flex items-center justify-center text-foreground shrink-0">
                <Smartphone size={32} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-foreground">
                    {request.modelName || request.deviceModel}
                  </h3>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#D97706]">
                    {request.status.replace(/[-_]/g, " ")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {[request.modelCode, request.releaseYear]
                    .filter(Boolean)
                    .join(" • ") || "Model details pending"}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/20"
                    style={{ backgroundColor: colourHexFor(request.colour) }}
                  />
                  <span className="text-xs text-muted-foreground font-medium">
                    {request.colour || "Colour not specified"}
                  </span>
                  {request.condition && (
                    <span className="text-xs text-muted-foreground">
                      • Condition: {request.condition}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col md:items-end justify-between gap-2">
              <div className="text-left md:text-right">
                <span className="text-sm font-black text-muted-foreground">
                  #{resolveCanonicalBarcode(request as unknown as Record<string, any>)}
                </span>
                <p className="text-xs text-muted-foreground">
                  {format(
                    new Date(request.createdAt),
                    "MMM dd, yyyy · hh:mm a",
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowLabelModal(true)}
                  className="rounded-full text-xs font-bold h-9 px-4"
                >
                  <Tag size={14} className="mr-1.5" /> Label (58×35 mm)
                </Button>
                <Button
                  onClick={generateInvoicePDF}
                  className="bg-[#10B981] hover:bg-[#10B981]/90 text-white rounded-full text-xs font-bold h-9 px-5 shadow-sm"
                >
                  Invoice PDF
                </Button>
              </div>
            </div>
          </div>

          {/* Customer Summary Card */}
          <div className="bg-card border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#DCFCE7] flex items-center justify-center text-[#16A34A] shrink-0">
                <User size={20} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {request.firstName}
                </h4>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mt-0.5">
                  <span className="flex items-center gap-1">
                    <Phone size={12} /> {request.phoneNumber || "N/A"}
                  </span>
                  <span className="flex items-center gap-1">
                    <Mail size={12} /> {request.email}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Tabs Navigation */}
          <div className="flex border-b border-border gap-6 overflow-x-auto scrollbar-none">
            {[
              { id: "overview", label: "Overview" },
              { id: "issues", label: `Issues (${issues.length})` },
              { id: "parts", label: "Parts" },
              { id: "photos", label: `Photos (${evidencePhotos.length})` },
              { id: "history", label: "History" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDetailsTab(tab.id as any)}
                className={`pb-3 text-sm font-bold border-b-2 whitespace-nowrap transition-all ${
                  detailsTab === tab.id
                    ? "border-[#10B981] text-[#10B981]"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column (Changes by Tab) */}
            <div className="lg:col-span-2 space-y-6">
              {/* TAB 1: OVERVIEW */}
              {detailsTab === "overview" && (
                <>
                  {/* Timeline Stepper */}
                  <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm">
                    <h3 className="text-base font-black text-foreground mb-4">
                      Repair Status Progression
                    </h3>
                    <div className="relative border-l-2 border-border dark:border-yellow-400 ml-4 space-y-8 pb-4">
                      {(isUnableToRepair
                        ? timelineSteps.filter((step) =>
                            [
                              "order_booked",
                              "order_assigned",
                              "reassigned",
                              "diagnosing",
                              "quote_sent",
                            ].includes(step.id),
                          )
                        : timelineSteps
                      ).map((step, index) => {
                        const isCompleted =
                          isUnableToRepair ||
                          isCompletedStatus ||
                          index < currentStepIndex;

                        const isActive =
                          !isUnableToRepair &&
                          !isCompletedStatus &&
                          index === currentStepIndex;

                        let dotStyle =
                          "bg-muted border-border text-muted-foreground";

                        if (isCompleted) {
                          dotStyle =
                            "bg-[#10B981] border-[#10B981] text-white shadow-sm";
                        } else if (isActive) {
                          dotStyle =
                            "bg-blue-500 border-blue-500 text-white shadow-[0_0_0_4px_rgba(59,130,246,0.2)]";
                        }

                        return (
                          <div key={step.id} className="relative pl-8">
                            <div
                              className={`absolute -left-[11px] top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all ${dotStyle}`}
                            >
                              {isCompleted && <CheckCircle2 size={12} />}
                              {isActive && (
                                <div className="h-2 w-2 rounded-full bg-white" />
                              )}
                              {!isCompleted && !isActive && (
                                <div className="h-2 w-2 rounded-full bg-muted-foreground/60" />
                              )}
                            </div>

                            <div>
                              <div className="flex items-center gap-3">
                                <h4
                                  className={`text-base font-bold ${
                                    isCompleted || isActive
                                      ? "text-foreground"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {step.label}
                                </h4>
                                {isActive && (
                                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                                    Active
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-medium text-muted-foreground mt-1">
                                {step.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Device Information Card with Edit */}
                  <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                    <h3 className="text-base font-black text-foreground">
                      Device Information
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Brand
                        </span>
                        <p className="text-foreground font-bold mt-0.5">
                          {request.brand || "Unknown"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Model
                        </span>
                        <p className="text-foreground font-bold mt-0.5 wrap-break-word">
                          {request.modelName || request.deviceModel}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Model Code
                        </span>
                        <p className="text-foreground font-bold mt-0.5">
                          {request.modelCode || "—"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Year
                        </span>
                        <p className="text-foreground font-bold mt-0.5">
                          {request.releaseYear || "—"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Intake Condition
                        </span>
                        <p className="text-foreground font-bold mt-0.5">
                          {request.condition || "Not specified"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Colour
                        </span>
                        <p className="text-foreground font-bold mt-0.5 flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: colourHexFor(request.colour) }}
                          />
                          {request.colour || "Not specified"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          IMEI Number
                        </span>
                        <p className="text-foreground font-bold mt-0.5 font-mono">
                          {request.IMEINumber || "Not provided"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground font-semibold">
                          Serial Number
                        </span>
                        <p className="text-foreground font-bold mt-0.5 font-mono">
                          {request.serialNumber || "Not provided"}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border sm:col-span-2">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <Lock size={12} /> Device Passcode
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {!request.devicePasscode?.hasPasscode
                                ? "None"
                                : passcodeVisible && revealedPasscode
                                  ? revealedPasscode.type === "pattern"
                                    ? `Pattern (${revealedPasscode.value})`
                                    : revealedPasscode.value
                                  : request.devicePasscode?.maskedValue || "••••"}
                            </p>
                          </div>
                          {request.devicePasscode?.hasPasscode && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={revealingPasscode}
                              onClick={() => handleTogglePasscodeReveal()}
                              className="rounded-full h-8 text-xs font-bold"
                            >
                              {revealingPasscode ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : passcodeVisible ? (
                                <>
                                  <EyeOff size={13} className="mr-1" /> Hide
                                </>
                              ) : (
                                <>
                                  <Eye size={13} className="mr-1" /> Reveal
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                        {passcodeVisible &&
                          revealedPasscode?.type === "pattern" &&
                          parsePatternNodes(revealedPasscode.value).length > 0 && (
                            <div className="mt-3">
                              <PatternGrid
                                nodes={parsePatternNodes(revealedPasscode.value)}
                                size={108}
                              />
                            </div>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Technician Details Card */}
                  {(request.technician ||
                    request.technicianDetails?.name ||
                    request.technicianDetails?.companyName ||
                    request.technicianDetails?.phone ||
                    request.technicianDetails?.email ||
                    request.technicianDetails?.address) && (
                    <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                      <h3 className="text-base font-black text-foreground flex items-center gap-2">
                        <Wrench size={16} className="text-[#10B981]" />
                        Technician Details
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {(request.technicianDetails?.name ||
                          request.technician) && (
                          <div className="p-3 rounded-xl bg-surface border border-border">
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <User size={12} /> Technician Name
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {request.technicianDetails?.name ||
                                request.technician}
                            </p>
                          </div>
                        )}
                        {request.technicianDetails?.companyName && (
                          <div className="p-3 rounded-xl bg-surface border border-border">
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <Building2 size={12} /> Company Name
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {request.technicianDetails.companyName}
                            </p>
                          </div>
                        )}
                        {request.technicianDetails?.phone && (
                          <div className="p-3 rounded-xl bg-surface border border-border">
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <Phone size={12} /> Phone Number
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {request.technicianDetails.phone}
                            </p>
                          </div>
                        )}
                        {request.technicianDetails?.email && (
                          <div className="p-3 rounded-xl bg-surface border border-border">
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <Mail size={12} /> Email Address
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {request.technicianDetails.email}
                            </p>
                          </div>
                        )}
                        {request.technicianDetails?.address && (
                          <div className="p-3 rounded-xl bg-surface border border-border sm:col-span-2">
                            <span className="text-muted-foreground font-semibold flex items-center gap-1.5">
                              <MapPin size={12} /> Address
                            </span>
                            <p className="text-foreground font-bold mt-0.5">
                              {request.technicianDetails.address}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Repair Issues Card */}
                  <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-black text-foreground">
                        Repair Issues
                      </h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowIssueEditorModal(true)}
                        className="rounded-full text-xs font-bold"
                      >
                        <Wrench size={13} className="mr-1" /> Edit Faults / Prices
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {issues.map((iss: any, idx: number) => {
                        const cat = issueCategoryFromRaw(iss);
                        const probs = issueProblemsFromRaw(iss);
                        const estPrice = issuePriceFromRaw(iss);
                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-xl bg-surface border border-border flex items-start justify-between"
                          >
                            <div>
                              <h4 className="text-sm font-bold text-foreground">
                                {cat}
                              </h4>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {probs.map((p: string) => (
                                  <span
                                    key={p}
                                    className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#10B981]/15 text-[#10B981]"
                                  >
                                    {p}
                                  </span>
                                ))}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Est. {iss.estimatedTime || "1–2 Hours"}
                              </p>
                            </div>
                            <span className="text-sm font-black text-foreground">
                              {estPrice > 0
                                ? `£${estPrice.toFixed(2)}`
                                : "Price TBC"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: ISSUES */}
              {detailsTab === "issues" && (
                <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-foreground">
                      Selected Issues Breakdown
                    </h3>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowIssueEditorModal(true)}
                      className="rounded-full text-xs font-bold"
                    >
                      <Wrench size={13} className="mr-1" /> Diagnose / Edit Faults
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {issues.map((iss: any, idx: number) => {
                      const cat = issueCategoryFromRaw(iss);
                      const probs = issueProblemsFromRaw(iss);
                      const estPrice = issuePriceFromRaw(iss);
                      return (
                        <div
                          key={idx}
                          className="p-5 rounded-2xl bg-surface border border-border space-y-2"
                        >
                          <div className="flex justify-between items-center">
                            <h4 className="text-sm font-black text-foreground">
                              {cat}
                            </h4>
                            <span className="text-sm font-black text-[#10B981]">
                              {estPrice > 0
                                ? `£${estPrice.toFixed(2)}`
                                : "Price TBC"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {probs.map((p: string) => (
                              <span
                                key={p}
                                className="px-2.5 py-1 rounded-md text-xs font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        {iss.additionalDetails && (
                          <p className="text-xs text-muted-foreground pt-1">
                            {iss.additionalDetails}
                          </p>
                        )}
                        {iss.selectedPart && (
                          <div className="p-3 rounded-xl bg-card border border-border text-xs">
                            <span className="font-bold text-foreground">
                              Part: {iss.selectedPart.variantName}
                            </span>
                            <span className="text-muted-foreground block text-[11px]">
                              SKU: {iss.selectedPart.sku} • £
                              {iss.selectedPart.price?.toFixed(2)}
                            </span>
                          </div>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Estimated duration: {iss.estimatedTime || "1–2 Hours"}
                        </p>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: PARTS */}
              {detailsTab === "parts" && (
                <RepairJobPartsSection
                  repairRequestId={request._id}
                  deviceModel={request.deviceModel}
                  description={request.description}
                  repairStatus={request.status}
                  shopId={(request as any).shopId}
                  onStockUpdated={() => refetch()}
                />
              )}

              {/* TAB 4: PHOTOS (with 30-Day Auto Delete Notice strictly matching Image 4) */}
              {detailsTab === "photos" && (
                <div className="space-y-6">
                  {/* 30-Day Warning Card */}
                  <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex gap-3 items-start">
                    <Info size={18} className="text-blue-500 mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-sm font-bold text-blue-800 dark:text-blue-200">
                        Photos are automatically deleted after 30 days.
                      </h4>
                      <p className="text-xs text-blue-600/90 dark:text-blue-300/90 mt-0.5">
                        These images are used for repair diagnosis only and will
                        not be stored permanently.
                      </p>
                    </div>
                  </div>

                  {/* Photo Details Card */}
                  <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-3">
                    <h4 className="text-sm font-black text-foreground">
                      Photo Details
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground flex items-center gap-1.5 font-bold">
                          <Calendar size={13} /> Uploaded
                        </span>
                        <p className="text-foreground font-black mt-1">
                          {format(
                            new Date(request.createdAt),
                            "dd MMM yyyy, hh:mm a",
                          )}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground flex items-center gap-1.5 font-bold">
                          <Clock3 size={13} /> Auto delete on
                        </span>
                        <p className="text-[#D97706] font-black mt-1">
                          in 30 days
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <span className="text-muted-foreground flex items-center gap-1.5 font-bold">
                          <Shield size={13} /> Used for
                        </span>
                        <p className="text-foreground font-black mt-1">
                          Repair diagnosis only
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Photos Grid */}
                  <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                    <h4 className="text-sm font-black text-foreground">
                      Evidence Photos ({evidencePhotos.length})
                    </h4>
                    {evidencePhotos.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No evidence photos uploaded for this repair request yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 gap-3">
                        {evidencePhotos.map((photo: any, idx: number) => {
                          const isComp =
                            photo?.photoType === "completion" ||
                            String(photo?.usedFor || "")
                              .toLowerCase()
                              .includes("completion");
                          return (
                            <div
                              key={idx}
                              className="aspect-square rounded-2xl overflow-hidden border border-border relative group"
                            >
                              <img
                                src={photo.url}
                                alt={isComp ? "Completion" : "Booking Intake"}
                                className="w-full h-full object-cover"
                              />
                              <span
                                className={`absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold text-white ${
                                  isComp ? "bg-emerald-700/90" : "bg-slate-800/85"
                                }`}
                              >
                                {isComp ? "Completion" : "Booking"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="p-3.5 rounded-xl bg-surface border border-border/80 text-[11px] text-muted-foreground flex items-center gap-2">
                      <Info size={14} />
                      After 30 days, all evidence photos for this repair request
                      will be permanently deleted from our systems.
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: HISTORY */}
              {detailsTab === "history" && (
                <div className="bg-card border border-border rounded-[28px] p-6 shadow-sm space-y-4">
                  <h3 className="text-base font-black text-foreground">
                    Audit Events History
                  </h3>
                  <div className="relative border-l-2 border-[#10B981] ml-3 space-y-6 pb-2">
                    {historyEvents.map((evt: any, i: number) => (
                      <div key={i} className="relative pl-6">
                        <div className="absolute -left-[9px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-white">
                          <CheckCircle2 size={10} />
                        </div>
                        <div>
                          <div className="flex justify-between items-center">
                            <h4 className="text-sm font-bold text-foreground">
                              {evt.event}
                            </h4>
                            <span className="text-[11px] text-muted-foreground">
                              {evt.createdAt}
                            </span>
                          </div>
                          {evt.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {evt.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Technician Feedback Section (Only when completed) */}
              {request.status === "completed" && (
                <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5 text-white" />
                      </div>
                      <h3 className="text-xl font-black text-foreground">
                        Technician Feedback
                      </h3>
                    </div>
                    {!(request as any).technicianFeedback && (
                      <Button
                        onClick={handleGenerateTechnicianFeedback}
                        disabled={isGeneratingFeedback}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 h-10 font-black text-xs uppercase tracking-widest transition-all active:scale-95"
                      >
                        {isGeneratingFeedback ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Generate AI Feedback"
                        )}
                      </Button>
                    )}
                  </div>

                  {(request as any).technicianFeedback ? (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 rounded-2xl p-6 border border-blue-200 dark:border-blue-800">
                      <div className="flex gap-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                            <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed">
                            {(request as any).technicianFeedback}
                          </p>
                          <p className="text-xs text-muted-foreground mt-3">
                            🤖 AI-generated feedback based on repair completion
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-surface rounded-2xl p-6 text-center">
                      <p className="text-sm text-muted-foreground">
                        Click the button above to generate AI-powered technician
                        feedback for this completed repair.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Issue Description Card */}
              {/* <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm space-y-4">
                <h3 className="text-xl font-black text-foreground">
                  Issue Description
                </h3>
                <div className="bg-surface rounded-2xl p-6 min-h-[140px]">
                  <p className="text-sm font-bold text-muted-foreground leading-relaxed">
                    {request.description}
                  </p>
                </div>
              </div> */}

              {/* Customer Details Card */}
              <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm space-y-6">
                <h3 className="text-xl font-black text-foreground">
                  Customer Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-surface rounded-xl flex items-center justify-center text-muted-foreground">
                      <User size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
                        Name
                      </p>
                      <p className="text-sm font-black text-foreground leading-none">
                        {request.firstName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-surface rounded-xl flex items-center justify-center text-muted-foreground">
                      <Phone size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
                        Phone
                      </p>
                      <p className="text-sm font-black text-foreground leading-none">
                        {request.phoneNumber || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-surface rounded-xl flex items-center justify-center text-muted-foreground">
                      <Mail size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
                        Email
                      </p>
                      <p className="text-sm font-black text-foreground leading-none">
                        {request.email}
                      </p>
                    </div>
                  </div>
                  {/* <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-surface rounded-xl flex items-center justify-center text-muted-foreground">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">
                        Location
                      </p>
                      <p className="text-sm font-black text-foreground leading-none">
                        {typeof request.userId === "object"
                          ? request.userId.location
                          : "Lahore, Pakistan"}
                      </p>
                    </div>
                  </div> */}
                </div>
              </div>
              {/* Status Actions Section */}
              {(request.status === "submitted" ||
                request.status === "request_submitted") && (
                <div className="bg-card border border-border rounded-[32px] p-6 shadow-sm flex flex-wrap gap-4 items-center">
                  <Button
                    onClick={() => handleStatusUpdate("in_review")}
                    className="bg-[#22C55E] hover:bg-[#16A34A] text-white rounded-full px-8 h-12 font-black text-xs uppercase tracking-widest transition-transform active:scale-95 shadow-lg shadow-green-500/20"
                    disabled={updateStatus.isPending}
                  >
                    In Review
                  </Button>
                  <Button
                    onClick={() => handleStatusUpdate("rejected")}
                    className="bg-[#EF4444] hover:bg-[#DC2626] text-white rounded-full px-8 h-12 font-black text-xs uppercase tracking-widest transition-transform active:scale-95 shadow-lg shadow-red-500/20"
                    disabled={updateStatus.isPending}
                  >
                    Reject
                  </Button>
                </div>
              )}

              {request.status === "approved" && (
                <div className="bg-card border border-border rounded-[32px] p-6 shadow-sm flex flex-wrap gap-4 items-center">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-1">
                      Next Step
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      Customer has approved the quote. Start the repair when
                      ready.
                    </p>
                  </div>
                  <Button
                    onClick={() => handleStatusUpdate("repair_in_progress")}
                    className="bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-full px-8 h-12 font-black text-xs uppercase tracking-widest transition-transform active:scale-95 shadow-lg shadow-purple-500/20 shrink-0"
                    disabled={updateStatus.isPending}
                  >
                    Start Repair
                  </Button>
                </div>
              )}

              {request.status === "repair_in_progress" && (
                <div className="bg-card border border-border rounded-[32px] p-6 shadow-sm flex flex-wrap gap-4 items-center">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-1">
                      Repair Active
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      Click below once all hardware work is finished.
                    </p>
                  </div>
                  <Button
                    onClick={() => handleStatusUpdate("completed")}
                    className="bg-[#22C55E] hover:bg-[#16A34A] text-white rounded-full px-8 h-12 font-black text-xs uppercase tracking-widest transition-transform active:scale-95 shadow-lg shadow-green-500/20 shrink-0"
                    disabled={updateStatus.isPending}
                  >
                    Mark as Completed
                  </Button>
                </div>
              )}

              {request.status === "quote_accepted" && (
                <div className="bg-card border border-border rounded-[32px] p-6 shadow-sm flex flex-wrap gap-4 items-center">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-1">
                      Quote Accepted
                    </p>
                    <p className="text-sm font-bold text-foreground">
                      Mark the repair as completed when all work is finished.
                    </p>
                  </div>
                  <Button
                    onClick={() => handleStatusUpdate("completed")}
                    className="bg-[#22C55E] hover:bg-[#16A34A] text-white rounded-full px-8 h-12 font-black text-xs uppercase tracking-widest transition-transform active:scale-95 shadow-lg shadow-green-500/20 shrink-0"
                    disabled={updateStatus.isPending}
                  >
                    Mark as Completed
                  </Button>
                </div>
              )}

              {/* Sent Notes & Quotes History */}
              {request.shopkeeperNotes &&
                request.shopkeeperNotes.length > 0 && (
                  <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black text-foreground">
                        Notes & Quotes History
                      </h3>
                      <span className="px-3 py-1 bg-surface rounded-full text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        {request.shopkeeperNotes.length} Entries
                      </span>
                    </div>
                    <div className="space-y-4">
                      {request.shopkeeperNotes
                        .slice()
                        .reverse()
                        .map((note, idx) => (
                          <div
                            key={note._id || idx}
                            className="bg-surface rounded-2xl p-5 border border-border/50 space-y-3"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-black text-xs">
                                  {idx + 1}
                                </span>
                                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                  {format(
                                    new Date(note.date),
                                    "MMM dd, hh:mm a",
                                  )}
                                </span>
                              </div>
                              {(note.cost || note.estimatedDays) && (
                                <div className="flex items-center gap-3">
                                  {note.cost && (
                                    <span className="text-sm font-black text-foreground">
                                      {"$"}
                                      {formatCurrency(note.cost)}
                                    </span>
                                  )}
                                  {note.estimatedDays && (
                                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[10px] font-black uppercase">
                                      {note.estimatedDays} Days
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                            <p className="text-sm font-medium text-foreground/80 leading-relaxed">
                              {note.message}
                            </p>
                            {note.images && note.images.length > 0 && (
                              <div className="flex gap-2 pt-2">
                                {note.images.map((img, i) => (
                                  <div
                                    key={i}
                                    className="relative w-12 h-12 rounded-lg overflow-hidden border border-border"
                                  >
                                    <Image
                                      src={img.url}
                                      alt="Note proof"
                                      fill
                                      className="object-cover"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

              {request.waitingForPartsDays &&
                request.waitingForPartsDescription && (
                  <div className="bg-card border border-border rounded-[32px] p-8 shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black text-foreground">
                        Waiting For Parts Details
                      </h3>

                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-widest">
                        {request.waitingForPartsDays} Days
                      </span>
                    </div>

                    <div className="bg-surface rounded-2xl p-6 border border-border/50 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                          <Clock3 className="w-5 h-5 text-blue-600" />
                        </div>

                        <div>
                          <h4 className="text-sm font-black text-foreground">
                            Parts Currently Unavailable
                          </h4>

                          <p className="text-xs font-medium text-muted-foreground">
                            Estimated waiting time:{" "}
                            {request.waitingForPartsDays} days
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-card border border-border p-5">
                        <p className="text-sm leading-relaxed font-medium text-foreground/80">
                          {request.waitingForPartsDescription}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Upload Evidence Photo */}
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-foreground">
                      Upload Evidence Photo
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Attach a picture to this repair request.
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-4 py-6 text-center transition hover:border-primary hover:bg-primary/5">
                  <ImagePlus className="mb-2 h-6 w-6 text-muted-foreground" />
                  <span className="text-sm font-semibold text-foreground">
                    {selectedImage ? selectedImage.name : "Choose image"}
                  </span>
                  <span className="mt-1 text-xs text-muted-foreground">
                    JPG, PNG, or WEBP
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setSelectedImage(file);
                      if (file) {
                        setImagePreview(URL.createObjectURL(file));
                      } else {
                        setImagePreview(null);
                      }
                    }}
                  />
                </label>

                {imagePreview && (
                  <div className="relative h-40 overflow-hidden rounded-2xl border border-border">
                    <Image
                      src={imagePreview}
                      alt="Selected preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPhotoStage("booking")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                      photoStage === "booking"
                        ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981]"
                        : "border-border bg-surface text-muted-foreground"
                    }`}
                  >
                    Booking Intake Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoStage("completion")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                      photoStage === "completion"
                        ? "border-[#10B981] bg-[#10B981]/10 text-[#10B981]"
                        : "border-border bg-surface text-muted-foreground"
                    }`}
                  >
                    Completion Proof Photo
                  </button>
                </div>

                <textarea
                  value={uploadNote}
                  onChange={(e) => setUploadNote(e.target.value)}
                  placeholder="Optional note for this photo"
                  className="min-h-20 w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />

                <Button
                  onClick={handleImageUpload}
                  disabled={!selectedImage || uploadRepairPhotos.isPending}
                  className="w-full rounded-full bg-primary text-primary-foreground font-black"
                >
                  {uploadRepairPhotos.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Upload {photoStage === "completion" ? "Completion" : "Booking"} Photo
                </Button>
              </div>

              {/* Approval Required */}

              <div className="rounded-3xl border border-yellow-200 bg-yellow-50/50 p-6 shadow-sm dark:bg-yellow-900/10 dark:border-yellow-900/50">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-black text-foreground">
                    Change Repair Status
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => {
                      updateResentQuote.mutate({
                        id: id!,
                        status: "order-assigned",
                      });
                    }}
                    variant="outline"
                    className="flex-1 cursor-pointer rounded-full !bg-[#EF4444] hover:text-white font-bold h-11"
                  >
                    Order Assigned
                  </Button>

                  <Button
                    onClick={async () => {
                      await updateResentQuote.mutateAsync({
                        id: id!,
                        status: "diagnosing",
                      });
                      setShowIssueEditorModal(true);
                    }}
                    variant="outline"
                    className="flex-1 cursor-pointer rounded-full !bg-[#84CC16] hover:text-white font-bold h-11"
                  >
                    Diagnosing
                  </Button>

                  <Button
                    onClick={() => {
                      updateResentQuote.mutate({
                        id: id!,
                        status: "start-work",
                      });
                    }}
                    variant="outline"
                    className="flex-1 cursor-pointer rounded-full !bg-[#F59E0B] hover:text-white font-bold h-11"
                  >
                    Repairing Device
                  </Button>

                  <Button
                    onClick={() => {
                      setShowOfferModal(true);
                    }}
                    variant="outline"
                    className="flex-1 cursor-pointer rounded-full !bg-[#3B82F6] hover:text-white font-bold h-11"
                  >
                    Waiting for Parts
                  </Button>

                  <RepairOfferModal
                    isOpen={showOfferModal}
                    onClose={() => setShowOfferModal(false)}
                    id={id}
                  />

                  <Button
                    type="button"
                    onClick={async () => {
                      await updateResentQuote.mutateAsync({
                        id: id!,
                        status: "ready-for-collection",
                      });
                      setShowLabelModal(true);
                    }}
                    variant="outline"
                    className="flex-1 cursor-pointer rounded-full !bg-teal-600 text-white hover:text-white font-bold h-11"
                  >
                    Ready to Collect
                  </Button>

                  <Button
                    className="flex-1 rounded-full font-bold h-11 cursor-pointer !bg-[#84CC16] text-primary-foreground shadow-lg shadow-primary/20"
                    onClick={() => setIsConfirmOpen(true)}
                    // disabled={updateResentQuote.isPending}
                  >
                    Completed
                  </Button>

                  {isCompletedStatus && (
                    <Button
                      className="flex-1 rounded-full font-bold h-11 cursor-pointer !bg-[#2216cc] text-primary-foreground shadow-lg shadow-primary/20"
                      onClick={() => setIsReassignModalOpen(true)}
                    >
                      Reassigned
                    </Button>
                  )}

                  <Button
                    type="button"
                    onClick={() => setShowUnableToRepairModal(true)}
                    className="col-span-2 w-full rounded-full font-bold h-11 cursor-pointer !bg-[#EF4444] hover:!bg-red-600 text-white flex items-center justify-center gap-2 uppercase tracking-wide shadow-md shadow-red-500/20"
                  >
                    <XCircle size={18} />
                    Unable to Repair
                  </Button>

                  <UnableToRepairModal
                    isOpen={showUnableToRepairModal}
                    onClose={() => setShowUnableToRepairModal(false)}
                    repairRequest={request}
                    onSuccess={() => refetch()}
                  />

                  <RepairRequestFormModal
                    shopkeeper={null}
                    isOpen={isReassignModalOpen}
                    onClose={() => setIsReassignModalOpen(false)}
                    mode="reassign"
                    repairRequest={request}
                  />

                  {isConfirmOpen && (
                    <AlertDialog
                      open={isConfirmOpen}
                      onOpenChange={setIsConfirmOpen}
                    >
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-xl font-bold text-amber-600 flex items-center gap-2">
                            Attention Required!
                          </AlertDialogTitle>
                          <AlertDialogDescription className="text-base text-gray-700 pt-2 font-medium">
                            Make sure to collect the device IMEI or serial
                            number
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="mt-4">
                          <AlertDialogCancel
                            className=" hover:text-foreground"
                            onClick={() => setIsConfirmOpen(false)}
                          >
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-[#84CC16] hover:bg-[#6da812] text-white"
                            onClick={async () => {
                              setIsConfirmOpen(false);
                              // First update status to completed
                              await updateResentQuote.mutateAsync({
                                id,
                                status: "completed",
                              });
                              // Then generate technician feedback
                              await handleGenerateTechnicianFeedback();
                            }}
                          >
                            Yes, Collected & Complete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          {/* Navigation: Prev */}
          {lightbox.urls.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightbox(
                  (prev) =>
                    prev && {
                      ...prev,
                      index:
                        (prev.index - 1 + prev.urls.length) % prev.urls.length,
                    },
                );
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <ChevronLeft size={22} />
            </button>
          )}

          {/* Image */}
          <div
            className="relative max-w-[90vw] max-h-[90vh] w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full h-full">
              <Image
                src={lightbox.urls[lightbox.index]}
                alt={`Proof ${lightbox.index + 1}`}
                fill
                className="object-contain"
              />
            </div>
          </div>

          {/* Navigation: Next */}
          {lightbox.urls.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightbox(
                  (prev) =>
                    prev && {
                      ...prev,
                      index: (prev.index + 1) % prev.urls.length,
                    },
                );
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <ChevronRight size={22} />
            </button>
          )}

          {/* Counter & Close */}
          <div className="absolute top-4 right-4 flex items-center gap-3">
            {lightbox.urls.length > 1 && (
              <span className="text-white/60 text-xs font-bold tabular-nums">
                {lightbox.index + 1} / {lightbox.urls.length}
              </span>
            )}
            <button
              onClick={() => setLightbox(null)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Diagnostic Confirmed Faults / Prices / Parts Modal */}
      <RepairIssueEditorModal
        isOpen={showIssueEditorModal}
        onClose={() => setShowIssueEditorModal(false)}
        deviceModelName={request.modelName || request.deviceModel}
        deviceModelCode={request.modelCode}
        shopId={(request as any).shopId}
        initialIssues={issues}
        isSaving={updateRepairDetails.isPending}
        onSave={handleSaveDiagnosisIssues}
      />

      {/* 58 x 35 mm Job Label Modal */}
      <RepairJobLabelModal
        key={`${request._id}-${request.status}`}
        isOpen={showLabelModal}
        onClose={() => setShowLabelModal(false)}
        request={request}
      />

      {/* Authorised Technician PIN Verification for Passcode Reveal */}
      {showPinDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <Lock size={16} className="text-[#10B981]" /> Technician Verification Required
            </h3>
            <p className="text-xs text-muted-foreground">
              Only authorised technicians can reveal a customer device passcode. Enter a technician PIN to unlock:
            </p>
            <input
              type="password"
              inputMode="numeric"
              value={staffPinInput}
              onChange={(e) => setStaffPinInput(e.target.value)}
              placeholder="Technician PIN"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm text-foreground focus:outline-none focus:border-[#10B981]"
            />
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowPinDialog(false);
                  setStaffPinInput("");
                }}
                className="flex-1 rounded-full font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!staffPinInput.trim() || revealingPasscode}
                onClick={() => handleTogglePasscodeReveal(staffPinInput.trim())}
                className="flex-1 rounded-full bg-[#10B981] hover:bg-[#059669] text-white font-bold"
              >
                {revealingPasscode ? "Verifying..." : "Reveal"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
