class Registry {
  constructor(issuer = "admin") {
    this.issuer = issuer;
    this.pool = 0;
    this.holders = [];
  }

  findHolder(holderId) {
    for (const row of this.holders) {
      if (row.id === holderId || String(row.id).toLowerCase() === String(holderId).toLowerCase()) {
        return row;
      }
    }
    return null;
  }

  getHolders() {
    return this.holders;
  }

  remaining(holderId) {
    const row = this.findHolder(holderId);
    if (!row) {
      return null;
    }
    return row.remaining;
  }

  addHolder(caller, holderId, allocation = 100, label = "", status = "eligible") {
    if (caller !== this.issuer) {
      return { ok: false, error: "caller is not the issuer" };
    }
    if (!holderId || !String(holderId).trim()) {
      return { ok: false, error: "holder id required" };
    }
    this.holders.push({
      id: holderId,
      remaining: allocation,
      label: label || holderId,
      status: status || "eligible",
    });
    console.log("added " + holderId + " by " + caller);
    return { ok: true };
  }

  issue(amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "amount must be greater than 0" };
    }
    this.pool = this.pool + amount;
    return { ok: true, pool: this.pool };
  }

  redeem(holderId, amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "amount must be greater than 0" };
    }
    const row = this.findHolder(holderId);
    if (!row) {
      return { ok: false, error: "unknown holder" };
    }
    if (amount > row.remaining) {
      return { ok: false, error: "amount exceeds remaining allocation" };
    }
    this.pool = this.pool - amount;
    row.remaining = row.remaining - amount;
    return { ok: true, pool: this.pool, holder: row.id, remaining: row.remaining };
  }
}

module.exports = { Registry };
