const passwordInput = document.getElementById("passwordInput");
const toggleVisibility = document.getElementById("toggleVisibility");
const meterBar = document.getElementById("meterBar");
const strengthLabel = document.getElementById("strengthLabel");
const entropyLabel = document.getElementById("entropyLabel");
const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const feedback = document.getElementById("feedback");

const rules = {
  length: document.getElementById("rule-length"),
  lower: document.getElementById("rule-lower"),
  upper: document.getElementById("rule-upper"),
  number: document.getElementById("rule-number"),
  symbol: document.getElementById("rule-symbol"),
  common: document.getElementById("rule-common"),
};

const COMMON_PATTERNS = [
  "123456",
  "password",
  "qwerty",
  "admin",
  "letmein",
  "abc123",
  "iloveyou",
];

function setRuleState(el, isValid) {
  el.classList.toggle("valid", isValid);
  el.classList.toggle("invalid", !isValid);
}

function estimateEntropy(pw) {
  if (!pw) return 0;
  let charset = 0;
  if (/[a-z]/.test(pw)) charset += 26;
  if (/[A-Z]/.test(pw)) charset += 26;
  if (/[0-9]/.test(pw)) charset += 10;
  if (/[^A-Za-z0-9]/.test(pw)) charset += 32;
  if (charset === 0) return 0;
  return Math.round(pw.length * Math.log2(charset));
}

function evaluatePassword(pw) {
  const hasLength = pw.length >= 12;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasSymbol = /[^A-Za-z0-9]/.test(pw);

  const lowerPw = pw.toLowerCase();
  const hasCommon =
    pw.length === 0 ||
    COMMON_PATTERNS.some((pattern) => lowerPw.includes(pattern)) ||
    /(.)\1{2,}/.test(pw);

  setRuleState(rules.length, hasLength);
  setRuleState(rules.lower, hasLower);
  setRuleState(rules.upper, hasUpper);
  setRuleState(rules.number, hasNumber);
  setRuleState(rules.symbol, hasSymbol);
  setRuleState(rules.common, !hasCommon);

  const entropy = estimateEntropy(pw);
  entropyLabel.textContent = `Entropy: ${entropy} bits`;

  if (!pw) {
    meterBar.style.width = "0%";
    meterBar.style.backgroundColor = "transparent";
    strengthLabel.textContent = "Strength: —";
    return;
  }

  let score = 0;
  if (hasLength) score++;
  if (hasLower) score++;
  if (hasUpper) score++;
  if (hasNumber) score++;
  if (hasSymbol) score++;
  if (!hasCommon) score++;

  const levels = [
    { max: 2, label: "Weak", width: "25%", color: "#ef4444" },
    { max: 4, label: "Fair", width: "55%", color: "#f59e0b" },
    { max: 5, label: "Good", width: "80%", color: "#3b82f6" },
    { max: 6, label: "Strong", width: "100%", color: "#22c55e" },
  ];

  const level = levels.find((l) => score <= l.max) || levels[levels.length - 1];
  meterBar.style.width = level.width;
  meterBar.style.backgroundColor = level.color;
  strengthLabel.textContent = `Strength: ${level.label}`;
}

function generateStrongPassword(length = 16) {
  const pools = [
    "abcdefghijklmnopqrstuvwxyz",
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "0123456789",
    "!@#$%^&*()-_=+",
  ];
  const allChars = pools.join("");
  const randomValues = new Uint32Array(length);
  crypto.getRandomValues(randomValues);

  // Ensure at least one character from each pool
  const chars = pools.map((pool, i) => pool[randomValues[i] % pool.length]);
  for (let i = pools.length; i < length; i++) {
    chars.push(allChars[randomValues[i] % allChars.length]);
  }

  // Fisher-Yates shuffle using crypto randomness
  const shuffleValues = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleValues);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleValues[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

passwordInput.addEventListener("input", (e) => {
  feedback.textContent = "";
  evaluatePassword(e.target.value);
});

toggleVisibility.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  toggleVisibility.textContent = isHidden ? "Hide" : "Show";
  toggleVisibility.setAttribute(
    "aria-label",
    isHidden ? "Hide password" : "Show password"
  );
});

generateBtn.addEventListener("click", () => {
  const generated = generateStrongPassword(16);
  passwordInput.value = generated;
  passwordInput.type = "text";
  toggleVisibility.textContent = "Hide";
  evaluatePassword(generated);
  feedback.textContent = "Generated a 16-character password with Web Crypto.";
});

copyBtn.addEventListener("click", async () => {
  if (!passwordInput.value) {
    feedback.textContent = "Nothing to copy.";
    return;
  }
  try {
    await navigator.clipboard.writeText(passwordInput.value);
    feedback.textContent = "Copied to clipboard.";
  } catch {
    feedback.textContent = "Clipboard access denied in this browser.";
  }
});