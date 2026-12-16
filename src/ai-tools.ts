// src/ai-tools.ts
//
// The core built-in AI tools, as a typed, design-time catalog. Apps learn the core
// tools from HERE (autocomplete + docs), not by probing an endpoint — so they know
// what exists and how to call it at build time. The server-side registry
// (GET /ai/catalog) remains the runtime source of truth and is where future
// app-contributed tools appear; this list is the curated, tested core set that ships
// with the SDK. Adding a core tool is a deliberate change here plus a version bump.

import type { AiToolName, AiToolCapability } from './types/ai'

export interface BuiltinAiToolDescriptor {
  /** Canonical tool name, e.g. 'web.search'. */
  name: AiToolName
  /** One-line summary of what the tool does (mirrors the server registry). */
  description: string
  /** Capability tags the tool requires. */
  capabilities: AiToolCapability[]
  /** Grouping for tool-picker UIs. */
  group: 'web' | 'vision' | 'image' | 'media' | 'net' | 'text' | 'knowledge'
}

/** Stable name constants — reference tools without stringly-typed literals. */
export const AI_TOOL_NAMES = {
  WEB_FETCH_PAGE: 'web.fetchPage',
  WEB_EXTRACT_SCHEMA: 'web.extractSchema',
  WEB_SCREENSHOT: 'web.screenshot',
  WEB_SEARCH: 'web.search',
  BRAND_ASSETS: 'brand.assets',
  DOCUMENT_READ: 'document.read',
  DATA_EXTRACT: 'data.extract',
  IMAGE_DESCRIBE: 'image.describe',
  IMAGE_GENERATE: 'image.generate',
  IMAGE_FROM_REFERENCE: 'image.fromReference',
  IMAGE_SEARCH_STOCK: 'image.searchStock',
  IMAGE_TRANSFORM: 'image.transform',
  IMAGE_OCR: 'image.ocr',
  PDF_CREATE: 'pdf.create',
  PDF_FILL: 'pdf.fill',
  PDF_MERGE: 'pdf.merge',
  PDF_INSPECT: 'pdf.inspect',
  PDF_RENDER: 'pdf.render',
  PDF_EXTRACT: 'pdf.extract',
  PDF_DECODE_BARCODES: 'pdf.decodeBarcodes',
  PDF_INSPECT_GRAPHICS: 'pdf.inspectGraphics',
  PDF_EDIT: 'pdf.edit',
  PDF_PREFLIGHT: 'pdf.preflight',
  PDF_PRINT_READY: 'pdf.printReady',
  HTTP_REQUEST: 'http.request',
  TRANSLATE: 'translate',
  KNOWLEDGE_SEARCH: 'knowledge.admin.search',
} as const satisfies Record<string, AiToolName>

/** The curated core toolset shipped with the SDK. */
export const BUILTIN_AI_TOOLS: BuiltinAiToolDescriptor[] = [
  { name: 'knowledge.admin.search', group: 'knowledge', capabilities: ['knowledge:read'],
    description: "Search the business's own knowledge (help articles, manuals, docs) by meaning and keywords; returns passages with links." },
  { name: 'web.search', group: 'web', capabilities: ['web:read'],
    description: 'Search the live web; returns candidate results (url/title/description) to then read.' },
  { name: 'web.fetchPage', group: 'web', capabilities: ['web:read'],
    description: 'Fetch a web page and return clean markdown, metadata, and any schema.org JSON-LD.' },
  { name: 'web.extractSchema', group: 'web', capabilities: ['web:read'],
    description: 'Fetch a URL and return only its schema.org structured data of a given @type (deterministic).' },
  { name: 'document.read', group: 'web', capabilities: ['web:read'],
    description: 'Read a document at a URL — PDF, deck, doc, or article — into clean markdown text.' },
  { name: 'data.extract', group: 'web', capabilities: ['web:read'],
    description: 'Extract typed JSON from a page given a schema and/or prompt — turn a page into UI data.' },
  { name: 'brand.assets', group: 'web', capabilities: ['web:read'],
    description: "Extract a site's brand elements — logo, colours, design — plus page metadata." },
  { name: 'web.screenshot', group: 'web', capabilities: ['web:read'],
    description: 'Capture a page screenshot; returns a hosted image URL you can read with image.describe.' },
  { name: 'image.describe', group: 'vision', capabilities: ['ai:vision'],
    description: 'Describe an image or read its text (vision / image-to-text).' },
  { name: 'image.generate', group: 'image', capabilities: ['ai:image'],
    description: 'Generate a new image from a text prompt; returns a hosted image URL.' },
  { name: 'image.fromReference', group: 'image', capabilities: ['ai:image'],
    description: 'Generate an image guided by reference image(s) plus a prompt (image-to-image).' },
  { name: 'image.searchStock', group: 'image', capabilities: ['ai:image'],
    description: 'Search stock photography (Unsplash) for real photos matching a query.' },
  { name: 'image.transform', group: 'media', capabilities: ['media:image'],
    description: 'Transform an image: resize/crop/rotate/flip/grayscale/tint/format-convert/compress → hosted URL.' },
  { name: 'pdf.create', group: 'media', capabilities: ['media:pdf'],
    description: 'Render HTML (or one fragment per page) to a PDF, 1:1: exact page sizes (width/height/unit) for labels, many pages per call, text and SVG kept vector, no scripts. Returns a public URL, an expiring private link, or base64; identical inputs reuse the cached render.' },
  { name: 'pdf.fill', group: 'media', capabilities: ['media:pdf'],
    description: 'Fill an AcroForm PDF\'s fields from a { field: value } map → hosted URL.' },
  { name: 'pdf.merge', group: 'media', capabilities: ['media:pdf'],
    description: 'Merge several PDFs (by URL) into one → hosted URL.' },
  { name: 'pdf.inspect', group: 'media', capabilities: ['web:read'],
    description: 'Cheaply introspect a PDF before any AI call: page count/sizes, whether each page has an extractable text layer, whether a raster image is present, and a routing recommendation (text-native → cheap text pass; curve-only/raster → vision/OCR). Deterministic, no AI.' },
  { name: 'pdf.render', group: 'media', capabilities: ['web:read'],
    description: 'Rasterize a single PDF page — or just a region (clip {x0,y0,x1,y1}, 0–1 from top-left) — to a PNG at a controllable DPI and return a permanent hosted image URL. Max 40 MP per call; larger requests return code "too_large" with suggestedDpi.' },
  { name: 'image.ocr', group: 'media', capabilities: ['web:read'],
    description: 'Deterministic OCR (Google Vision, no generative model): exact characters with per-word confidence and pixel boxes, plus lines as printed. Input an imageUrl, or a PDF url + page + dpi + optional clip. For small print and outlined text — never "corrects" misspellings.' },
  { name: 'pdf.extract', group: 'media', capabilities: ['web:read', 'ai:vision'],
    description: 'Extract typed JSON from a PDF in one call given a schema and/or prompt. Auto-routes: text-layer pages use cheap text extraction; curve-only/raster pages are rendered and read with vision. Optional per-field confidence/source (includeConfidence) and bounding boxes (includeBoxes).' },
  { name: 'pdf.decodeBarcodes', group: 'media', capabilities: ['web:read'],
    description: 'Deterministically decode 1D/2D barcodes (EAN/UPC/QR/Code128/DataMatrix/…) on a PDF page by rasterizing and running a WASM decoder — reliable barcode/QR values where vision hallucinates. Returns value, symbology, page, bbox, confidence. No AI.' },
  { name: 'pdf.inspectGraphics', group: 'media', capabilities: ['web:read'],
    description: 'Prepress structural inspection: per-page vector-path/image/outlined-text counts + colour spaces used, plus document-level named SPOT colours (e.g. "PANTONE 871 C"). Answers whether spot/foil plates survived. Deterministic, no AI.' },
  { name: 'pdf.edit', group: 'media', capabilities: ['web:read', 'media:pdf'],
    description: 'Edit an existing PDF: replace LIVE text (glyph-exact removal so neighbouring text never moves; redrawn in the original font when it has the glyphs, else an embedded fallback; CMYK/spot colour kept; matches may span lines), add text and images in boxes (cmyk converts images for print). Returns url + per-item results with verified flags. Outlined text cannot be edited.' },
  { name: 'pdf.preflight', group: 'media', capabilities: ['web:read'],
    description: 'Prepress preflight without changing the PDF: non-embedded fonts, RGB/Lab content, missing TrimBox/BleedBox and short bleed, low effective image resolution, transparency, white overprint, annotations, hidden layers, missing PDF/X output intent. Severity follows the target profile. No AI.' },
  { name: 'pdf.printReady', group: 'media', capabilities: ['web:read', 'media:pdf'],
    description: 'Prepare a PDF for print: text outlined to curves (or live embedded fonts), RGB/Lab -> CMYK with a real press profile (or grey), spot colours kept or converted, comments removed, layers chosen by name, optional image downsampling, page selection, boxes from included bleed, crop marks and transparency flattening; mark as PDF/X-1a or PDF/X-4 with the output intent embedded, then preflight the RESULT. Returns url + report { compliant, findings, changes }.' },
  { name: 'http.request', group: 'net', capabilities: ['net:http'],
    description: 'SSRF-guarded outbound HTTP(S) request to a public URL; returns status/headers/body.' },
  { name: 'translate', group: 'text', capabilities: ['ai:text'],
    description: 'Translate text into one or more target languages (generic, model-based).' },
]

/** Look up a core tool descriptor by name. */
export function getBuiltinAiTool(name: AiToolName): BuiltinAiToolDescriptor | undefined {
  return BUILTIN_AI_TOOLS.find((t) => t.name === name)
}
