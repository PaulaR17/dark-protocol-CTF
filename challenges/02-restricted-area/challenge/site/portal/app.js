async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", enc);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

const EXPECTED_HASH = "d2277b5d3ed881a5aa5331699ddac64bb5c3907e59da673b01fe3615c016c0e7";

const input = document.getElementById("tokenInput");
const btn = document.getElementById("unlockBtn");
const result = document.getElementById("result");
const hiddenArea = document.getElementById("hiddenArea");

btn.addEventListener("click", async () => {
  result.textContent = "";
  const value = (input.value || "").trim();
  if (!value) {
    result.textContent = "Please enter a proof key.";
    return;
  }

  const h = await sha256(value);
  if (h === EXPECTED_HASH) {
    result.textContent = "Access granted.";
    hiddenArea.classList.remove("hidden");
  } else {
    result.textContent = "Access denied.";
    hiddenArea.classList.add("hidden");
  }
});
