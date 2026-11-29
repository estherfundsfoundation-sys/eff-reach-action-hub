/* Reads the words on a Finals Fuel schedule inside the student's own browser (29 Nov 2026, Shayna: alumni keep their
   .edu email, "so we need a fall schedule"). A PDF is read with pdfjs-dist; a photo or screenshot with tesseract.js,
   loaded from jsDelivr only when needed. The text goes to MyEFF once, where eff_finals_submit checks it for Fall 2026
   and her name and keeps only yes/no answers, never the text. A file we can't read (HEIC, a scan that fails) is
   returned as "" and the application waits for a person instead of being refused. */

type Tess = { recognize: (img: Blob | string, lang: string) => Promise<{ data: { text: string } }> };
declare global { interface Window { Tesseract?: Tess } }

let tessLoading: Promise<Tess> | null = null;
function loadTesseract(): Promise<Tess> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tessLoading) return tessLoading;
  tessLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.async = true;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("no tesseract")));
    s.onerror = () => { tessLoading = null; reject(new Error("tesseract failed to load")); };
    document.head.appendChild(s);
  });
  return tessLoading;
}

/* Shrinks a big phone screenshot so reading takes seconds, not a minute. */
async function shrink(file: File): Promise<Blob | File> {
  try {
    const bmp = await createImageBitmap(file);
    const max = 2000, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k >= 1) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b || file), "image/png"));
  } catch { return file; }
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

export async function readSchedule(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  try {
    if (file.type === "application/pdf" || name.endsWith(".pdf")) {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      let text = "";
      for (let p = 1; p <= Math.min(pdf.numPages, 6); p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        text += content.items.map((it) => ("str" in it ? `${it.str}${it.hasEOL ? "\n" : " "}` : "")).join("") + "\n";
      }
      return text.slice(0, 8000);
    }
    if (/heic|heif/.test(file.type) || /\.(heic|heif)$/.test(name)) return "";
    if (!file.type.startsWith("image/")) return "";
    const T = await loadTesseract();
    const r = await withTimeout(T.recognize(await shrink(file), "eng"), 75000);
    return (r.data.text || "").slice(0, 8000);
  } catch {
    return "";
  }
}
