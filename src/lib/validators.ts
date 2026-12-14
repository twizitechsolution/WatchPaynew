import { z } from "zod";

export const loginSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  ref: z.string().trim().optional(),
  otp: z.string().trim().optional(),
});

export const forgotPasswordSchema = z.object({
  mobile: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Please enter a valid 10-digit mobile number"),
  otp: z.string().trim().optional(),
  newPassword: z.string().min(6, "Password must be at least 6 characters").optional(),
});

export const createAccountSchema = z
  .object({
    type: z.enum(["SAVING", "CURRENT", "CORPORATE", "UPI", "USDT_TRC20", "USDT_BEP20"]),
    holderName: z.string().trim().optional(),
    bankName: z.string().trim().optional(),
    accountNumber: z.string().trim().optional(),
    confirmAccountNumber: z.string().trim().optional(),
    ifscCode: z.string().trim().optional(),
    branchName: z.string().trim().optional(),
    registeredMobile: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Registered mobile must be 10 digits"),
    upiApp: z.string().trim().optional(),
    upiId: z.string().trim().optional(),
    walletApp: z.string().trim().optional(),
    walletAddress: z.string().trim().optional(),
    walletQrUrl: z.string().trim().optional(),
    accountPin: z
      .string()
      .trim()
      .regex(/^\d{4,6}$/, "Account PIN must be 4-6 digits"),
  })
  .superRefine((data, ctx) => {
    if (data.type === "UPI") {
      if (!data.holderName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["holderName"],
          message: "Account Holder Name is required",
        });
      }
      if (!data.upiId || !data.upiId.includes("@")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["upiId"],
          message: "Please enter a valid UPI ID (e.g. name@upi)",
        });
      }
    } else if (data.type === "USDT_TRC20") {
      if (!data.walletApp) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["walletApp"], message: "Wallet App Name is required" });
      }
      if (!data.walletAddress || !/^T[A-Za-z0-9]{25,40}$/.test(data.walletAddress)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["walletAddress"],
          message: "TRC20 wallet address must start with 'T' (34 characters)",
        });
      }
    } else if (data.type === "USDT_BEP20") {
      if (!data.walletApp) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["walletApp"], message: "Wallet App Name is required" });
      }
      if (!data.walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(data.walletAddress)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["walletAddress"],
          message: "BEP20 wallet address must start with '0x' (42 characters)",
        });
      }
    } else {
      if (!data.holderName) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["holderName"], message: "Account Holder Name is required" });
      }
      if (!data.bankName) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["bankName"], message: "Bank Name is required" });
      }
      if (!data.accountNumber || data.accountNumber.length < 6) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["accountNumber"], message: "Valid Account Number is required" });
      }
      if (data.accountNumber !== data.confirmAccountNumber) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["confirmAccountNumber"], message: "Account numbers do not match" });
      }
      if (!data.ifscCode || !/^[A-Za-z0-9]{11}$/.test(data.ifscCode)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ifscCode"], message: "IFSC Code must be 11 alphanumeric characters" });
      }
    }
  });

export const withdrawalSchema = z.object({
  linkedAccountId: z.number().int().positive("Please select a valid account"),
  amount: z.number().min(200, "Minimum withdrawal amount is ₹200.00"),
});

export const supportTicketSchema = z.object({
  category: z.enum([
    "Account Issue",
    "Payment Issue",
    "Profile / UID Issue",
    "Document / Upload Issue",
    "Technical Issue",
    "Other",
  ]),
  uidRef: z.string().trim().optional(),
  transactionRef: z.string().trim().optional(),
  subject: z.string().trim().min(3, "Subject is required").max(150),
  description: z.string().trim().min(10, "Please describe your problem (min 10 chars)"),
  attachmentUrl: z.string().trim().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(6, "New password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm password is required"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "New passwords do not match",
  });

export const bonusCodeSchema = z.object({
  code: z.string().trim().min(3, "Enter a valid bonus code").max(30),
});
