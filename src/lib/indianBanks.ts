export interface IndianBankItem {
  name: string;
  shortName: string;
  ifscPrefix: string;
  logo: string;
}

export const INDIAN_BANKS: IndianBankItem[] = [
  { name: "State Bank of India", shortName: "SBI", ifscPrefix: "SBIN", logo: "/assets/img/banks/sbi.png" },
  { name: "HDFC Bank", shortName: "HDFC", ifscPrefix: "HDFC", logo: "/assets/img/banks/hdfc.png" },
  { name: "ICICI Bank", shortName: "ICICI", ifscPrefix: "ICIC", logo: "/assets/img/banks/icici.png" },
  { name: "Axis Bank", shortName: "Axis", ifscPrefix: "UTIB", logo: "/assets/img/banks/axis.png" },
  { name: "Kotak Mahindra Bank", shortName: "Kotak", ifscPrefix: "KKBK", logo: "/assets/img/banks/kotak.png" },
  { name: "Bank of Baroda", shortName: "BoB", ifscPrefix: "BARB", logo: "/assets/img/banks/bob.png" },
  { name: "Canara Bank", shortName: "Canara", ifscPrefix: "CNRB", logo: "/assets/img/banks/canara.png" },
  { name: "Bank of India", shortName: "BOI", ifscPrefix: "BKID", logo: "/assets/img/banks/bank-of-india.svg" },
  { name: "Punjab National Bank", shortName: "PNB", ifscPrefix: "PUNB", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Union Bank of India", shortName: "Union Bank", ifscPrefix: "UBIN", logo: "/assets/img/banks/default-bank.svg" },
  { name: "IndusInd Bank", shortName: "IndusInd", ifscPrefix: "INDB", logo: "/assets/img/banks/indusind.png" },
  { name: "IDFC First Bank", shortName: "IDFC First", ifscPrefix: "IDFB", logo: "/assets/img/banks/idfc.png" },
  { name: "Yes Bank", shortName: "Yes Bank", ifscPrefix: "YESB", logo: "/assets/img/banks/yesbank.png" },
  { name: "Standard Chartered Bank", shortName: "Standard Chartered", ifscPrefix: "SCBL", logo: "/assets/img/banks/scb.png" },
  { name: "RBL Bank", shortName: "RBL", ifscPrefix: "RATN", logo: "/assets/img/banks/rbl.png" },
  { name: "UCO Bank", shortName: "UCO", ifscPrefix: "UCBA", logo: "/assets/img/banks/uco.png" },
  { name: "AU Small Finance Bank", shortName: "AU Bank", ifscPrefix: "AUBL", logo: "/assets/img/banks/au.png" },
  { name: "Airtel Payments Bank", shortName: "Airtel Bank", ifscPrefix: "AIRP", logo: "/assets/img/banks/airtel.png" },
  { name: "Paytm Payments Bank", shortName: "Paytm Bank", ifscPrefix: "PYTM", logo: "/assets/img/upi/paytm.png" },
  { name: "Federal Bank", shortName: "Federal", ifscPrefix: "FDRL", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Indian Bank", shortName: "Indian Bank", ifscPrefix: "IDIB", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Central Bank of India", shortName: "Central Bank", ifscPrefix: "CBIN", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Indian Overseas Bank", shortName: "IOB", ifscPrefix: "IOBA", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Bank of Maharashtra", shortName: "BOM", ifscPrefix: "MAHB", logo: "/assets/img/banks/default-bank.svg" },
  { name: "Bandhan Bank", shortName: "Bandhan", ifscPrefix: "BDBL", logo: "/assets/img/banks/default-bank.svg" },
];

export const OFFICIAL_UPI_APPS: { name: string; logo: string }[] = [
  { name: "Google Pay", logo: "/assets/img/upi/gpay.png" },
  { name: "PhonePe", logo: "/assets/img/upi/phonepe.png" },
  { name: "Paytm", logo: "/assets/img/upi/paytm.png" },
  { name: "Navi", logo: "/assets/img/upi/navi.png" },
  { name: "BHIM", logo: "/assets/img/upi/bhim.png" },
  { name: "Amazon Pay", logo: "/assets/img/upi/amazonpay.png" },
  { name: "CRED", logo: "/assets/img/upi/cred.png" },
  { name: "Super.money", logo: "/assets/img/upi/supermoney.png" },
  { name: "WhatsApp Pay", logo: "/assets/img/upi/whatsapp.png" },
  { name: "Other", logo: "/assets/img/upi/upi.png" },
];

export function getOfficialBankLogo(bankName?: string | null, ifscCode?: string | null): string {
  const lower = (bankName || "").toLowerCase();
  const ifsc = (ifscCode || "").toUpperCase();

  for (const b of INDIAN_BANKS) {
    if (
      (ifsc && ifsc.startsWith(b.ifscPrefix)) ||
      (lower && (lower.includes(b.name.toLowerCase()) || lower.includes(b.shortName.toLowerCase())))
    ) {
      return b.logo;
    }
  }
  if (lower.includes("sbi")) return "/assets/img/banks/sbi.png";
  if (lower.includes("baroda")) return "/assets/img/banks/bob.png";
  return "/assets/img/banks/default-bank.svg";
}

export function getOfficialUpiLogo(upiApp?: string | null): string {
  const lower = (upiApp || "").toLowerCase();
  if (lower.includes("google") || lower.includes("gpay")) return "/assets/img/upi/gpay.png";
  if (lower.includes("phonepe")) return "/assets/img/upi/phonepe.png";
  if (lower.includes("paytm")) return "/assets/img/upi/paytm.png";
  if (lower.includes("navi")) return "/assets/img/upi/navi.png";
  if (lower.includes("bhim")) return "/assets/img/upi/bhim.png";
  if (lower.includes("amazon")) return "/assets/img/upi/amazonpay.png";
  if (lower.includes("cred")) return "/assets/img/upi/cred.png";
  if (lower.includes("super")) return "/assets/img/upi/supermoney.png";
  if (lower.includes("whatsapp")) return "/assets/img/upi/whatsapp.png";
  return "/assets/img/upi/upi.png";
}
