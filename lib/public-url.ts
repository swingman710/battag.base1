// Permanent public address printed on QR labels and used for shared report links.
// Labels outlive deployments, so never derive this from the page or request origin.
export const PUBLIC_ORIGIN='https://www.battag.work';
// Addresses the in-app scanner accepts. Retired hosts stay here so older labels still resolve by asset ID.
export const LABEL_ORIGINS=[PUBLIC_ORIGIN,'https://battag.work','https://battagbase1.vercel.app','https://battaglia-panel-qaqc.smartmacaw66.chatgpt.site','https://battaglia-panel-qaqc.qhgxy79jfv.chatgpt.site'];
