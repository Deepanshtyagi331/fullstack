const SESSION_KEY = "desk.issuer";

const issuerInput = document.getElementById("issuer");
const holderIdInput = document.getElementById("holder-id");
const labelInput = document.getElementById("label");
const allocationInput = document.getElementById("allocation");
const statusInput = document.getElementById("status");
const poolLine = document.getElementById("pool");
const issueAmountInput = document.getElementById("issue-amount");
const lookupIdInput = document.getElementById("lookup-id");
const lookupResult = document.getElementById("lookup-result");
const redeemAmountInput = document.getElementById("redeem-amount");
const rowsEl = document.getElementById("rows");

let statusFilter = "all";
let rows = [];

async function api(action, payload) {
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ action: action }, payload || {})),
  });
  return response.json();
}

async function refresh() {
  const poolData = await api("pool");
  poolLine.textContent = String(poolData && poolData.pool != null ? poolData.pool : 0);
  rows = await api("list");
  render();
}

function render() {
  const visible = rows.filter(function (holder) {
    return statusFilter === "all" || holder.status === statusFilter;
  });
  rowsEl.innerHTML = "";
  visible.forEach((holder) => {
    const item = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = holder.label;
    item.appendChild(label);
    item.appendChild(document.createTextNode(" " + holder.id + " remaining=" + holder.remaining));
    item.addEventListener("click", function () {
      onRedeem(holder.id);
    });
    rowsEl.appendChild(item);
  });

  document.querySelectorAll(".filters button").forEach((button) => {
    button.className = button.getAttribute("data-filter") === statusFilter ? "on" : "";
  });
}

function saveIssuer() {
  sessionStorage.setItem(SESSION_KEY, issuerInput.value);
}

async function addHolder() {
  const result = await api("add", {
    token: issuerInput.value,
    holder: holderIdInput.value,
    allocation: Number(allocationInput.value) || 100,
    label: labelInput.value,
    status: statusInput.value,
  });
  if (result && result.ok === false) {
    alert(result.error);
    return;
  }
  refresh();
}

async function issue() {
  const result = await api("issue", { amount: Number(issueAmountInput.value) || 0 });
  if (result && result.ok === false) {
    alert(result.error);
  }
  refresh();
}

async function onRedeem(id) {
  const result = await api("redeem", { holder: id, amount: Number(redeemAmountInput.value) });
  if (result && result.ok === false) {
    alert(result.error);
  }
  refresh();
}

async function lookup() {
  const value = await api("remaining", { holder: lookupIdInput.value });
  lookupResult.textContent = value === null ? "holder not found" : "remaining=" + value;
}

issuerInput.value = sessionStorage.getItem(SESSION_KEY) || "";

document.getElementById("save-issuer").addEventListener("click", saveIssuer);
document.getElementById("add").addEventListener("click", addHolder);
document.getElementById("issue").addEventListener("click", issue);
document.getElementById("lookup").addEventListener("click", lookup);
document.querySelectorAll(".filters button").forEach((button) => {
  button.addEventListener("click", function () {
    statusFilter = button.getAttribute("data-filter");
    render();
  });
});

refresh();
