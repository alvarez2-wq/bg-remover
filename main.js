import { removeBackground } from "@imgly/background-removal";

const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const processing = document.getElementById("processing");
const progressFill = document.getElementById("progressFill");
const result = document.getElementById("result");
const originalImg = document.getElementById("originalImg");
const resultImg = document.getElementById("resultImg");
const downloadBtn = document.getElementById("downloadBtn");
const copyBtn = document.getElementById("copyBtn");
const resetBtn = document.getElementById("resetBtn");

let resultBlob = null;
let originalFileName = "image";

// --- Drop handling ---
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("drag-over");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("drag-over");
});

dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith("image/")) {
    originalFileName = file.name.replace(/\.[^.]+$/, "");
    processImage(file);
  }
});

// --- Click to browse ---
browseBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  fileInput.click();
});

dropzone.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file) {
    originalFileName = file.name.replace(/\.[^.]+$/, "");
    processImage(file);
  }
});

// --- Paste from clipboard ---
document.addEventListener("paste", async (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;

  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) {
        originalFileName = "pasted-image";
        processImage(file);
        return;
      }
    }
  }
});

// --- Core processing ---
async function processImage(file) {
  // Show original preview
  const objectUrl = URL.createObjectURL(file);
  originalImg.src = objectUrl;

  // Switch to processing state
  dropzone.classList.add("hidden");
  result.classList.add("hidden");
  processing.classList.remove("hidden");
  progressFill.style.width = "0%";

  try {
    const blob = await removeBackground(file, {
      progress: (key, current, total) => {
        if (total > 0) {
          const pct = Math.round((current / total) * 100);
          progressFill.style.width = `${pct}%`;
        }
      },
    });

    resultBlob = blob;
    resultImg.src = URL.createObjectURL(blob);

    // Show result
    processing.classList.add("hidden");
    result.classList.remove("hidden");
  } catch (err) {
    console.error("Background removal failed:", err);
    processing.classList.add("hidden");
    dropzone.classList.remove("hidden");
    showToast("Something went wrong. Please try again.");
  }
}

// --- Download ---
downloadBtn.addEventListener("click", () => {
  if (!resultBlob) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(resultBlob);
  a.download = `${originalFileName}-no-bg.png`;
  a.click();
});

// --- Copy to clipboard ---
copyBtn.addEventListener("click", async () => {
  if (!resultBlob) return;
  try {
    // Ensure it's a PNG for clipboard compatibility
    const pngBlob =
      resultBlob.type === "image/png"
        ? resultBlob
        : await convertToPng(resultBlob);

    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": pngBlob }),
    ]);
    showToast("✓ Copied to clipboard!");
  } catch (err) {
    console.error("Copy failed:", err);
    showToast("Copy failed — try downloading instead.");
  }
});

function convertToPng(blob) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img, 0, 0);
      canvas.toBlob(resolve, "image/png");
    };
    img.src = URL.createObjectURL(blob);
  });
}

// --- Reset ---
resetBtn.addEventListener("click", () => {
  result.classList.add("hidden");
  dropzone.classList.remove("hidden");
  fileInput.value = "";
  resultBlob = null;
});

// --- Toast ---
function showToast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}
