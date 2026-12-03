export type ToolPhase = 1 | 2;
export type ToolStatus = "available" | "planned";
export type ImageOperation = "convert" | "compress" | "resize" | "crop" | "heic" | "pdf" | "basic" | "pdf-merge" | "pdf-split" | "pdf-edit" | "pdf-images" | "qr" | "exif";

export interface ToolDefinition {
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  description: string;
  keywords: string[];
  icon: string;
  phase: ToolPhase;
  status: ToolStatus;
  operation?: ImageOperation;
}

export const toolRegistry: ToolDefinition[] = [
  { name: "Word Counter", slug: "word-counter", category: "Writing", categorySlug: "writing", description: "Count words, characters, sentences, and estimated reading time.", keywords: ["text counter", "character count", "reading time"], icon: "text", phase: 1, status: "available", operation: "basic" },
  { name: "Password Generator", slug: "password-generator", category: "Security", categorySlug: "security", description: "Generate strong random passwords in your browser.", keywords: ["secure password", "random password", "crypto"], icon: "key", phase: 1, status: "available", operation: "basic" },
  { name: "QR Code Generator", slug: "qr-code-generator", category: "Utilities", categorySlug: "utilities", description: "Create and download a customizable QR code from a link or text.", keywords: ["qr", "barcode", "share", "URL", "PNG"], icon: "qr", phase: 1, status: "available", operation: "qr" },
  { name: "Color Picker", slug: "color-picker", category: "Design", categorySlug: "design", description: "Pick a color and copy HEX, RGB, or HSL values.", keywords: ["hex", "rgb", "hsl", "palette"], icon: "palette", phase: 1, status: "available", operation: "basic" },
  { name: "Percentage Calculator", slug: "percentage-calculator", category: "Calculators", categorySlug: "calculators", description: "Calculate a percentage, percentage change, or difference.", keywords: ["percent", "increase", "decrease"], icon: "percent", phase: 1, status: "available", operation: "basic" },
  { name: "EMI Calculator", slug: "emi-calculator", category: "Calculators", categorySlug: "calculators", description: "Estimate loan EMI and inspect the amortization schedule.", keywords: ["loan", "interest", "amortization", "monthly payment"], icon: "calculator", phase: 1, status: "available", operation: "basic" },
  { name: "GST Calculator", slug: "gst-calculator", category: "Calculators", categorySlug: "calculators", description: "Add or remove GST using inclusive and exclusive calculations.", keywords: ["india", "tax", "goods and services tax"], icon: "receipt", phase: 1, status: "available", operation: "basic" },
  { name: "SIP Calculator", slug: "sip-calculator", category: "Calculators", categorySlug: "calculators", description: "Estimate returns from a monthly systematic investment plan.", keywords: ["investment", "mutual fund", "returns"], icon: "chart", phase: 1, status: "available", operation: "basic" },
  { name: "Unit Converter", slug: "unit-converter", category: "Conversion", categorySlug: "conversion", description: "Convert common units of length, weight, temperature, and more.", keywords: ["measurement", "length", "weight", "temperature"], icon: "ruler", phase: 1, status: "available", operation: "basic" },
  { name: "JSON Formatter / Validator", slug: "json-formatter", category: "Developer", categorySlug: "developer", description: "Format, validate, and inspect JSON.", keywords: ["json pretty print", "minify", "developer"], icon: "braces", phase: 1, status: "available", operation: "basic" },
  { name: "Base64 Encode / Decode", slug: "base64-encoder-decoder", category: "Developer", categorySlug: "developer", description: "Encode text to Base64 or decode Base64 back to text.", keywords: ["base64", "encode", "decode"], icon: "binary", phase: 1, status: "available", operation: "basic" },
  { name: "Hash and UUID Generator", slug: "hash-uuid-generator", category: "Developer", categorySlug: "developer", description: "Generate SHA hashes and random UUIDs with browser crypto APIs.", keywords: ["sha-256", "sha-512", "uuid", "hash"], icon: "fingerprint", phase: 1, status: "available", operation: "basic" },
  { name: "Regex Tester", slug: "regex-tester", category: "Developer", categorySlug: "developer", description: "Test regular expressions against sample text and inspect matches.", keywords: ["regular expression", "pattern", "match"], icon: "regex", phase: 1, status: "planned" },
  { name: "Diff Checker", slug: "diff-checker", category: "Developer", categorySlug: "developer", description: "Compare two text blocks and highlight additions and removals.", keywords: ["compare text", "difference", "changed lines"], icon: "diff", phase: 1, status: "planned" },
  { name: "Image Converter", slug: "image-converter", category: "Images", categorySlug: "images", description: "Convert images between JPG, PNG, and WebP formats in your browser.", keywords: ["image format", "jpg", "png", "webp", "heic"], icon: "image", phase: 2, status: "available", operation: "convert" },
  { name: "Image Compressor", slug: "image-compressor", category: "Images", categorySlug: "images", description: "Reduce image file size and compare the output size before downloading.", keywords: ["compress image", "smaller image", "quality"], icon: "compress", phase: 2, status: "available", operation: "compress" },
  { name: "Image Resizer", slug: "image-resizer", category: "Images", categorySlug: "images", description: "Resize images to exact dimensions while preserving proportions.", keywords: ["resize image", "dimensions", "social media"], icon: "resize", phase: 2, status: "available", operation: "resize" },
  { name: "Image Cropper", slug: "image-cropper", category: "Images", categorySlug: "images", description: "Select and crop an image visually in your browser.", keywords: ["crop image", "trim image"], icon: "crop", phase: 2, status: "available", operation: "crop" },
  { name: "HEIC to JPG / PNG", slug: "heic-to-jpg-png", category: "Images", categorySlug: "images", description: "Convert iPhone HEIC and HEIF photos to JPG or PNG locally.", keywords: ["heic converter", "heif", "iphone photo", "jpg", "png"], icon: "heic", phase: 2, status: "available", operation: "heic" },
  { name: "Images to PDF", slug: "images-to-pdf", category: "Images", categorySlug: "images", description: "Combine images into a PDF with one image on each page.", keywords: ["jpg to pdf", "png to pdf", "photos to pdf"], icon: "pdf", phase: 2, status: "available", operation: "pdf" },
  { name: "PDF Merger", slug: "pdf-merger", category: "PDF", categorySlug: "pdf", description: "Combine PDF files, choose their order, and download one merged document.", keywords: ["merge pdf", "combine pdf", "join PDF"], icon: "merge", phase: 2, status: "available", operation: "pdf-merge" },
  { name: "PDF Splitter", slug: "pdf-splitter", category: "PDF", categorySlug: "pdf", description: "Extract a selected page range from a PDF into a new document.", keywords: ["split pdf", "extract pages", "page range"], icon: "split", phase: 2, status: "available", operation: "pdf-split" },
  { name: "Rotate & Delete PDF Pages", slug: "rotate-delete-pdf-pages", category: "PDF", categorySlug: "pdf", description: "Rotate selected pages or remove page ranges from a PDF.", keywords: ["rotate pdf", "delete pages", "remove pages"], icon: "rotate", phase: 2, status: "available", operation: "pdf-edit" },
  { name: "PDF to Images", slug: "pdf-to-images", category: "PDF", categorySlug: "pdf", description: "Render every PDF page as a downloadable PNG image in your browser.", keywords: ["pdf to png", "render pages", "pdf images"], icon: "pdf-image", phase: 2, status: "available", operation: "pdf-images" },
  { name: "EXIF Viewer / Remover", slug: "exif-viewer-remover", category: "Images", categorySlug: "images", description: "Inspect JPEG camera and GPS metadata, then remove embedded metadata before sharing.", keywords: ["metadata", "exif", "gps", "geolocation", "privacy", "camera information"], icon: "metadata", phase: 2, status: "available", operation: "exif" },
];
