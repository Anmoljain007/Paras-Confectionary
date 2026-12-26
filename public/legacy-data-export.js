const KEYS = [
  "paras-products-v4",
  "paras-products-v3",
  "paras-products-v2",
  "paras-categories-v3",
  "paras-categories-v2",
  "paras-orders-v1",
  "paras-inventory-v1",
  "paras-availability-v1",
];
const SESSION_KEYS = ["paras-admin-session-v1"];

const status = document.querySelector("#status");

document.querySelector("#export").addEventListener("click", () => {
  try {
    const records = {};
    for (const key of KEYS) {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      try {
        records[key] = { value: JSON.parse(raw) };
      } catch {
        records[key] = { invalidJson: true, raw };
      }
    }
    const sessionRecords = {};
    for (const key of SESSION_KEYS) {
      const raw = sessionStorage.getItem(key);
      if (raw === null) continue;
      try {
        sessionRecords[key] = { value: JSON.parse(raw) };
      } catch {
        sessionRecords[key] = { invalidJson: true, raw };
      }
    }

    const exportData = {
      format: "paras-local-store-export",
      version: 1,
      exportedAt: new Date().toISOString(),
      sourceOrigin: window.location.origin,
      review: { approved: false },
      records,
      sessionRecords,
    };
    const file = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `paras-local-store-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    status.textContent = `Exported ${Object.keys(records).length + Object.keys(sessionRecords).length} stored record(s). Browser data was not changed.`;
  } catch (error) {
    status.textContent = `Export failed: ${error.message || "browser storage is unavailable"}.`;
  }
});
