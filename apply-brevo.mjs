// BEFAST: sends email through Brevo's HTTPS API, which works on Render's free plan (SMTP ports are blocked there).
// Run from your project folder (the one containing "backend" and "frontend"):   node apply-brevo.mjs
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dec = (b) => Buffer.from(b, "base64").toString("utf8");
const notifyTs = "aW1wb3J0IG5vZGVtYWlsZXIgZnJvbSAibm9kZW1haWxlciI7CmltcG9ydCB7IGNvbmZpZyB9IGZyb20gIi4uL2NvbmZpZyI7CmltcG9ydCB7IHByaXNtYSB9IGZyb20gIi4uL2RiIjsKaW1wb3J0IHsgSHR0cEVycm9yIH0gZnJvbSAiLi4vdXRpbHMiOwoKY29uc3QgdHJhbnNwb3J0ID0gY29uZmlnLnNtdHAuaG9zdAogID8gbm9kZW1haWxlci5jcmVhdGVUcmFuc3BvcnQoewogICAgICBob3N0OiBjb25maWcuc210cC5ob3N0LAogICAgICBwb3J0OiBjb25maWcuc210cC5wb3J0LAogICAgICBzZWN1cmU6IGNvbmZpZy5zbXRwLnBvcnQgPT09IDQ2NSwKICAgICAgYXV0aDogY29uZmlnLnNtdHAudXNlciA/IHsgdXNlcjogY29uZmlnLnNtdHAudXNlciwgcGFzczogY29uZmlnLnNtdHAucGFzcyB9IDogdW5kZWZpbmVkLAogICAgfSkKICA6IG51bGw7CgovKioKICogU2VuZHMgb25lIGVtYWlsLiBQcmVmZXJlbmNlIG9yZGVyOgogKiAgMS4gQnJldm8ncyBIVFRQUyBBUEkgKEJSRVZPX0FQSV9LRVkpLiBXb3JrcyBvbiBSZW5kZXIncyBmcmVlIHBsYW4sIHdoaWNoIGJsb2NrcyBTTVRQIHBvcnRzLgogKiAgMi4gU01UUCAoU01UUF9IT1NULi4uKS4gTmVlZHMgYSBwYWlkIFJlbmRlciBwbGFuIG9yIGFub3RoZXIgaG9zdC4KICogIDMuIE5vIHByb3ZpZGVyIGNvbmZpZ3VyZWQ6IGxvZyB0aGUgZW1haWwgdG8gdGhlIGNvbnNvbGUgKGRldmVsb3BtZW50IG9ubHkpLgogKi8KYXN5bmMgZnVuY3Rpb24gZGVsaXZlcih0bzogc3RyaW5nLCBzdWJqZWN0OiBzdHJpbmcsIHRleHQ6IHN0cmluZykgewogIGlmIChjb25maWcuYnJldm9BcGlLZXkpIHsKICAgIGNvbnN0IG0gPSAvPChbXj5dKyk+Ly5leGVjKGNvbmZpZy5tYWlsRnJvbSk7CiAgICBjb25zdCBlbWFpbCA9IChtID8gbVsxXSA6IGNvbmZpZy5tYWlsRnJvbSkudHJpbSgpOwogICAgY29uc3QgbmFtZSA9IG0gPyBjb25maWcubWFpbEZyb20ucmVwbGFjZShtWzBdLCAiIikudHJpbSgpIHx8ICJCRUZBU1QgSGVhbHRoY2FyZSIgOiAiQkVGQVNUIEhlYWx0aGNhcmUiOwogICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goImh0dHBzOi8vYXBpLmJyZXZvLmNvbS92My9zbXRwL2VtYWlsIiwgewogICAgICBtZXRob2Q6ICJQT1NUIiwKICAgICAgaGVhZGVyczogeyAiYXBpLWtleSI6IGNvbmZpZy5icmV2b0FwaUtleSwgImNvbnRlbnQtdHlwZSI6ICJhcHBsaWNhdGlvbi9qc29uIiwgYWNjZXB0OiAiYXBwbGljYXRpb24vanNvbiIgfSwKICAgICAgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBzZW5kZXI6IHsgbmFtZSwgZW1haWwgfSwgdG86IFt7IGVtYWlsOiB0byB9XSwgc3ViamVjdCwgdGV4dENvbnRlbnQ6IHRleHQgfSksCiAgICB9KTsKICAgIGlmICghcmVzLm9rKSB0aHJvdyBuZXcgRXJyb3IoYEJyZXZvIEFQSSAke3Jlcy5zdGF0dXN9OiAke2F3YWl0IHJlcy50ZXh0KCl9YCk7CiAgICByZXR1cm47CiAgfQogIGlmICh0cmFuc3BvcnQpIHsKICAgIGF3YWl0IHRyYW5zcG9ydC5zZW5kTWFpbCh7IGZyb206IGNvbmZpZy5tYWlsRnJvbSwgdG8sIHN1YmplY3QsIHRleHQgfSk7CiAgICByZXR1cm47CiAgfQogIGNvbnNvbGUubG9nKGBbbWFpbCAtPiAke3RvfV0gJHtzdWJqZWN0fVxuJHt0ZXh0fWApOwp9CgovKioKICogU3RvcmVzIGFuIGluLWFwcCBub3RpZmljYXRpb24gYW5kIChvcHRpb25hbGx5KSBlbWFpbHMgdGhlIHVzZXIuCiAqIE5ldmVyIGluY2x1ZGUgbWVkaWNhbCBkZXRhaWxzIGluIHRoZSBib2R5OiBlbWFpbHMgYXJlIG5vdCBhIHNlY3VyZSBjaGFubmVsLgogKi8KZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIG5vdGlmeSh1c2VySWQ6IHN0cmluZywgdHlwZTogc3RyaW5nLCBib2R5OiBzdHJpbmcsIHNlbmRFbWFpbCA9IHRydWUpIHsKICB0cnkgewogICAgY29uc3QgdXNlciA9IGF3YWl0IHByaXNtYS51c2VyLmZpbmRVbmlxdWUoeyB3aGVyZTogeyBpZDogdXNlcklkIH0gfSk7CiAgICBpZiAoIXVzZXIpIHJldHVybjsKICAgIGF3YWl0IHByaXNtYS5ub3RpZmljYXRpb24uY3JlYXRlKHsgZGF0YTogeyB1c2VySWQsIHR5cGUsIGJvZHkgfSB9KTsKICAgIGlmICghc2VuZEVtYWlsKSByZXR1cm47CiAgICBhd2FpdCBkZWxpdmVyKHVzZXIuZW1haWwsIGBCRUZBU1Q6ICR7dHlwZX1gLCBgSGkgJHt1c2VyLm5hbWV9LFxuXG4ke2JvZHl9XG5cbk9wZW4gQkVGQVNUIHRvIHNlZSB0aGUgZGV0YWlscy5gKTsKICB9IGNhdGNoIChlcnIpIHsKICAgIGNvbnNvbGUuZXJyb3IoIm5vdGlmeSBmYWlsZWQiLCBlcnIpOwogIH0KfQoKLyoqIFNlbmRzIGEgcGxhaW4gZW1haWwgYW5kIG5ldmVyIHRocm93cyAodXNlZCB3aGVyZSB0aGUgZW1haWwgaXMgYSBuaWNlLXRvLWhhdmUpLiAqLwpleHBvcnQgYXN5bmMgZnVuY3Rpb24gc2VuZE1haWwodG86IHN0cmluZywgc3ViamVjdDogc3RyaW5nLCB0ZXh0OiBzdHJpbmcpIHsKICB0cnkgewogICAgYXdhaXQgZGVsaXZlcih0bywgc3ViamVjdCwgdGV4dCk7CiAgfSBjYXRjaCAoZXJyKSB7CiAgICBjb25zb2xlLmVycm9yKCJzZW5kTWFpbCBmYWlsZWQiLCBlcnIpOwogIH0KfQoKLyoqIFNlbmRzIGEgcGxhaW4gZW1haWwgYW5kIGZhaWxzIGxvdWRseSAodXNlZCBmb3IgdmVyaWZpY2F0aW9uIGNvZGVzLCB3aGljaCBhcmUgdXNlbGVzcyBpZiB0aGV5IG5ldmVyIGFycml2ZSkuICovCmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzZW5kTWFpbFN0cmljdCh0bzogc3RyaW5nLCBzdWJqZWN0OiBzdHJpbmcsIHRleHQ6IHN0cmluZykgewogIHRyeSB7CiAgICBhd2FpdCBkZWxpdmVyKHRvLCBzdWJqZWN0LCB0ZXh0KTsKICB9IGNhdGNoIChlcnIpIHsKICAgIGNvbnNvbGUuZXJyb3IoInNlbmRNYWlsU3RyaWN0IGZhaWxlZCIsIGVycik7CiAgICB0aHJvdyBuZXcgSHR0cEVycm9yKDUwMiwgIldlIGNvdWxkbid0IHNlbmQgdGhlIGVtYWlsIHJpZ2h0IG5vdy4gUGxlYXNlIHRyeSBhZ2FpbiBpbiBhIG1vbWVudCIpOwogIH0KfQo=";
const patches = [
  [
    "backend/src/config.ts",
    "brevoApiKey",
    "contactEmail: process.env.CONTACT_EMAIL",
    "brevoApiKey: process.env.BREVO_API_KEY ?? \"\", // email over HTTPS (works on Render free plan)\n  contactEmail: process.env.CONTACT_EMAIL"
  ],
  [
    "backend/src/routes/otp.ts",
    "sendMailStrict",
    "import { sendMail } from \"../services/notify\";",
    "import { sendMailStrict } from \"../services/notify\";"
  ],
  [
    "backend/src/routes/otp.ts",
    "await sendMailStrict(",
    "await sendMail(",
    "await sendMailStrict("
  ]
];
const results = [];

if (!fs.existsSync(path.join(root, "backend", "src"))) {
  console.error('Run this from your project folder (the one that contains "backend" and "frontend").');
  process.exit(1);
}
if (!fs.existsSync(path.join(root, "backend", "src", "routes", "otp.ts"))) {
  console.error("Run apply-otp.mjs first (backend/src/routes/otp.ts is missing).");
  process.exit(1);
}

const nf = path.join(root, "backend", "src", "services", "notify.ts");
fs.writeFileSync(nf, dec(notifyTs));
results.push(["OK     ", "rewrote backend/src/services/notify.ts"]);

for (const [rel, marker, anchor, replacement] of patches) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { results.push(["MISSING", rel + " not found"]); continue; }
  const s = fs.readFileSync(p, "utf8");
  if (s.includes(marker)) { results.push(["SKIP   ", rel + " already updated (" + marker + ")"]); continue; }
  if (!s.includes(anchor)) { results.push(["MISSING", rel + ": could not find: " + anchor]); continue; }
  fs.writeFileSync(p, s.replace(anchor, () => replacement));
  results.push(["OK     ", "patched " + rel + " (" + marker + ")"]);
}

const envEx = path.join(root, "backend", ".env.example");
if (fs.existsSync(envEx) && !fs.readFileSync(envEx, "utf8").includes("BREVO_API_KEY")) {
  fs.appendFileSync(envEx, "\n# Email through Brevo's HTTPS API (use this on Render's free plan). MAIL_FROM must be a sender verified in Brevo.\nBREVO_API_KEY=\n");
  results.push(["OK     ", "added BREVO_API_KEY to .env.example"]);
}

console.log("");
for (const [s, m] of results) console.log(s + " " + m);
const bad = results.some(([s]) => s.startsWith("MISSING"));
console.log(bad ? "\nSome steps could not be applied (MISSING above). Copy those lines and send them to your developer." : "\nDone. Next: git add . && git commit -m \"Send email via Brevo API\" && git push");
process.exit(bad ? 1 : 0);