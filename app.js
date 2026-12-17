(() => {
  const LAMPORTS_PER_SOL = 1_000_000_000;
  const BASE_TX_FEE_LAMPORTS = 5_000;
  const CLOSES_PER_TX = 12; // Safe legacy tx packing within Solana 1,232-byte MTU
  const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
  const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

  const KNOWN_MINTS = {
    "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v": "USDC",
    "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB": "USDT",
    "So11111111111111111111111111111111111111112": "wSOL",
    "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN": "JUP",
    "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263": "BONK",
    "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm": "WIF",
    "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3": "PYTH",
    "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL": "JTO",
    "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R": "RAY",
    "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE": "ORCA",
    "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So": "mSOL",
    "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn": "JitoSOL",
    "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo": "PYUSD"
  };

  const RPC_ENDPOINTS = {
    mainnet: [
      "https://solana-rpc.publicnode.com",
      "https://api.mainnet-beta.solana.com"
    ],
    devnet: [
      "https://api.devnet.solana.com"
    ]
  };

  const state = {
    wallet: "",
    network: "mainnet",
    solBalance: 0,
    solUsdPrice: null,
    slot: null,
    batchRef: "",
    auditTimestamp: "",
    qa: null,
    accounts: [],
    selectedPubkeys: new Set(),
    scriptMode: "cli",
    filter: "all",
    search: "",
    rpcUsed: ""
  };

  const el = {
    form: document.getElementById("auditForm"),
    walletInput: document.getElementById("walletInput"),
    networkSelect: document.getElementById("networkSelect"),
    auditBtn: document.getElementById("auditBtn"),
    sampleBtn: document.getElementById("sampleBtn"),
    navSampleBtn: document.getElementById("navSampleBtn"),
    toggleRpcBtn: document.getElementById("toggleRpcBtn"),
    customRpcRow: document.getElementById("customRpcRow"),
    customRpcInput: document.getElementById("customRpcInput"),
    clearRpcBtn: document.getElementById("clearRpcBtn"),
    errorBanner: document.getElementById("errorBanner"),
    infoBanner: document.getElementById("infoBanner"),
    resultsSection: document.getElementById("resultsSection"),
    emptyState: document.getElementById("emptyState"),
    statusDot: document.getElementById("statusDot"),
    statusText: document.getElementById("statusText"),
    statBalance: document.getElementById("statBalance"),
    statNetworkMeta: document.getElementById("statNetworkMeta"),
    statTotalAccounts: document.getElementById("statTotalAccounts"),
    statProgramSplit: document.getElementById("statProgramSplit"),
    statReclaimable: document.getElementById("statReclaimable"),
    statEmptyCount: document.getElementById("statEmptyCount"),
    statTotalLocked: document.getElementById("statTotalLocked"),
    statSlotMeta: document.getElementById("statSlotMeta"),
    segEmpty: document.getElementById("segEmpty"),
    segFrozen: document.getElementById("segFrozen"),
    segDust: document.getElementById("segDust"),
    segActive: document.getElementById("segActive"),
    figEmpty: document.getElementById("figEmpty"),
    figFrozen: document.getElementById("figFrozen"),
    figDust: document.getElementById("figDust"),
    figActive: document.getElementById("figActive"),
    cntAll: document.getElementById("cntAll"),
    cntEmpty: document.getElementById("cntEmpty"),
    cntFrozen: document.getElementById("cntFrozen"),
    cntDust: document.getElementById("cntDust"),
    cntActive: document.getElementById("cntActive"),
    qaStrip: document.getElementById("qaStrip"),
    qaBadge: document.getElementById("qaBadge"),
    qaBatchRef: document.getElementById("qaBatchRef"),
    qaOverlap: document.getElementById("qaOverlap"),
    qaChain: document.getElementById("qaChain"),
    qaVariance: document.getElementById("qaVariance"),
    toggleDiffBtn: document.getElementById("toggleDiffBtn"),
    shareLinkBtn: document.getElementById("shareLinkBtn"),
    diffStrip: document.getElementById("diffStrip"),
    diffSub: document.getElementById("diffSub"),
    diffClosed: document.getElementById("diffClosed"),
    diffReclaimed: document.getElementById("diffReclaimed"),
    diffRemaining: document.getElementById("diffRemaining"),
    diffEfficiency: document.getElementById("diffEfficiency"),
    selectAllSafe: document.getElementById("selectAllSafe"),
    tableSearch: document.getElementById("tableSearch"),
    ledgerBody: document.getElementById("ledgerBody"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    cliDrawerBtn: document.getElementById("cliDrawerBtn"),
    cliPanel: document.getElementById("cliPanel"),
    txMetaBar: document.getElementById("txMetaBar"),
    cliCode: document.getElementById("cliCode"),
    copyCliBtn: document.getElementById("copyCliBtn"),
    downloadScriptBtn: document.getElementById("downloadScriptBtn"),
    closeCliBtn: document.getElementById("closeCliBtn")
  };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isValidBase58(addr) {
    return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr);
  }

  function shortAddr(addr) {
    if (!addr || addr.length < 12) return addr;
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  }

  function formatSol(lamports) {
    return `${(lamports / LAMPORTS_PER_SOL).toFixed(4)} SOL`;
  }

  function formatUsd(lamports) {
    if (!state.solUsdPrice) return "";
    const usd = (lamports / LAMPORTS_PER_SOL) * state.solUsdPrice;
    return ` (~$${usd.toFixed(2)})`;
  }

  async function fetchSolPrice() {
    if (state.solUsdPrice) return state.solUsdPrice;
    try {
      const res = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT");
      if (!res.ok) return null;
      const data = await res.json();
      const price = Number(data?.price);
      if (Number.isFinite(price) && price > 0) {
        state.solUsdPrice = price;
        return price;
      }
    } catch {
      return null;
    }
    return null;
  }

  function setStatus(mode, text) {
    el.statusDot.className = "status-dot" + (mode ? ` ${mode}` : "");
    el.statusText.textContent = text;
  }

  function showError(msg) {
    el.errorBanner.textContent = msg;
    el.errorBanner.hidden = false;
  }

  function hideBanners() {
    el.errorBanner.hidden = true;
    el.infoBanner.hidden = true;
  }

  function showInfo(msg) {
    el.infoBanner.textContent = msg;
    el.infoBanner.hidden = false;
  }

  async function rpcCall(endpoint, method, params) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error.message || "RPC error");
      return json.result;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchLiveWallet(wallet, network) {
    const customUrl = (el.customRpcInput?.value || "").trim();
    const baseEndpoints = RPC_ENDPOINTS[network] || RPC_ENDPOINTS.mainnet;
    const endpoints = customUrl && /^https:\/\/.+/.test(customUrl)
      ? [customUrl, ...baseEndpoints]
      : baseEndpoints;
    let lastErr = null;

    for (const ep of endpoints) {
      try {
        const [balRes, splRes, t22Res] = await Promise.all([
          rpcCall(ep, "getBalance", [wallet]),
          rpcCall(ep, "getTokenAccountsByOwner", [
            wallet,
            { programId: TOKEN_PROGRAM_ID },
            { encoding: "jsonParsed" }
          ]),
          rpcCall(ep, "getTokenAccountsByOwner", [
            wallet,
            { programId: TOKEN_2022_PROGRAM_ID },
            { encoding: "jsonParsed" }
          ])
        ]);

        const parseAccounts = (list, programLabel) =>
          (list || []).map((item) => {
            const info = item.account?.data?.parsed?.info || {};
            const uiAmount = Number(info.tokenAmount?.uiAmount ?? 0);
            const rawAmount = info.tokenAmount?.amount || "0";
            const lamports = Number(item.account?.lamports || 2039280);
            const accountState = String(info.state || "initialized").toLowerCase();
            const restrictedClose = Boolean(info.closeAuthority && info.closeAuthority !== wallet);
            const extensions = Array.isArray(info.extensions) ? info.extensions : [];
            const hasWithheldFee = extensions.some((ext) => {
              const w = ext?.state?.withheldAmount;
              return w !== undefined && String(w) !== "0";
            });
            let category = "active";
            if (rawAmount === "0" || uiAmount === 0) {
              category = accountState === "frozen" || restrictedClose || hasWithheldFee ? "frozen" : "empty";
            } else if (uiAmount < 0.01) {
              category = "dust";
            }

            const mint = info.mint || "Unknown";
            return {
              pubkey: item.pubkey,
              mint,
              symbol: KNOWN_MINTS[mint] || "",
              program: programLabel,
              accountState: hasWithheldFee ? "withheld-fee" : (restrictedClose ? "restricted" : accountState),
              uiAmount,
              uiAmountString: info.tokenAmount?.uiAmountString || "0",
              lamports,
              category
            };
          });

        const accounts = [
          ...parseAccounts(splRes?.value, "SPL Token"),
          ...parseAccounts(t22Res?.value, "Token-2022")
        ];

        return {
          solBalance: Number(balRes?.value || 0),
          slot: balRes?.context?.slot || null,
          accounts,
          rpcUsed: ep
        };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("All RPC endpoints failed");
  }

  function buildDemoSnapshot() {
    const knownMints = [
      "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
      "So11111111111111111111111111111111111111112",
      "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
      "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
      "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm"
    ];
    const accounts = [];
    const baseChars = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    const fakeKey = (seed) => {
      let out = "";
      let n = seed * 9301 + 49297;
      for (let i = 0; i < 44; i++) {
        n = (n * 9301 + 49297) % 233280;
        out += baseChars[n % baseChars.length];
      }
      return out;
    };

    for (let i = 0; i < 42; i++) {
      let category = "empty";
      let accountState = "initialized";
      let uiAmount = 0;
      let uiAmountString = "0";
      if (i < 21) {
        category = "empty";
      } else if (i < 24) {
        category = "frozen";
        accountState = "frozen";
      } else if (i < 31) {
        category = "dust";
        uiAmount = Number((0.0004 * (i - 23)).toFixed(6));
        uiAmountString = String(uiAmount);
      } else {
        category = "active";
        uiAmount = Number(((i - 30) * 14.25).toFixed(2));
        uiAmountString = String(uiAmount);
      }

      const mint = i < knownMints.length ? knownMints[i] : fakeKey(i + 501);
      accounts.push({
        pubkey: fakeKey(i + 101),
        mint,
        symbol: KNOWN_MINTS[mint] || "",
        program: i % 7 === 0 ? "Token-2022" : "SPL Token",
        accountState,
        uiAmount,
        uiAmountString,
        lamports: i % 7 === 0 ? 2157600 : 2039280,
        category
      });
    }

    return {
      solBalance: 4_825_400_000,
      slot: 318940120,
      accounts,
      rpcUsed: "Offline Audit Snapshot"
    };
  }

  function buildLedgerEntries(rawAccounts, slot) {
    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
    const batchRef = `RS-${ymd}-${slot || "LIVE"}`;
    const voucherTypeMap = {
      empty: "Rent Reclaim",
      frozen: "Frozen Hold",
      dust: "Dust Hold",
      active: "Active Reserve"
    };

    const openingLockedLamports = rawAccounts.reduce((s, a) => s + a.lamports, 0);
    let runningLocked = openingLockedLamports;
    let prevVoucher = "OPENING";

    const entries = rawAccounts.map((a, idx) => {
      const voucherNo = `RLE-${String(idx + 1).padStart(4, "0")}`;
      const rentBeforeLamports = runningLocked;
      const rentDeltaLamports = a.category === "empty" ? -a.lamports : 0;
      const rentAfterLamports = rentBeforeLamports + rentDeltaLamports;

      const entry = {
        ...a,
        batchRef,
        voucherNo,
        prevRef: prevVoucher,
        voucherType: voucherTypeMap[a.category] || "Active Reserve",
        rentBeforeLamports,
        rentDeltaLamports,
        rentAfterLamports
      };

      runningLocked = rentAfterLamports;
      prevVoucher = voucherNo;
      return entry;
    });

    // Automated Reference Integrity QA (Zero-Overlap + Chained Reference + Lamport Reconciliation)
    const seenPubkeys = new Set();
    let duplicateCount = 0;
    let chainBreaks = 0;
    let expectedPrev = "OPENING";
    let expectedBefore = openingLockedLamports;

    for (const row of entries) {
      if (seenPubkeys.has(row.pubkey)) duplicateCount += 1;
      seenPubkeys.add(row.pubkey);

      if (row.prevRef !== expectedPrev || row.rentBeforeLamports !== expectedBefore) {
        chainBreaks += 1;
      }
      expectedPrev = row.voucherNo;
      expectedBefore = row.rentAfterLamports;
    }

    const totalReclaimable = entries
      .filter((e) => e.category === "empty")
      .reduce((s, e) => s + e.lamports, 0);
    const finalAfterLocked = entries.length > 0 ? entries[entries.length - 1].rentAfterLamports : 0;
    const lamportVariance = Math.abs((openingLockedLamports - finalAfterLocked) - totalReclaimable);

    return {
      batchRef,
      auditTimestamp: now.toISOString(),
      entries,
      qa: {
        pass: duplicateCount === 0 && chainBreaks === 0 && lamportVariance === 0,
        duplicateCount,
        chainBreaks,
        lamportVariance,
        lastVoucher: entries.length > 0 ? entries[entries.length - 1].voucherNo : "OPENING"
      }
    };
  }

  function renderResults(slot) {
    el.emptyState.hidden = true;
    el.resultsSection.hidden = false;

    const ledger = buildLedgerEntries(state.accounts, slot);
    state.slot = slot;
    state.batchRef = ledger.batchRef;
    state.auditTimestamp = ledger.auditTimestamp;
    state.accounts = ledger.entries;
    state.qa = ledger.qa;
    state.selectedPubkeys = new Set(
      state.accounts.filter((a) => a.category === "empty").map((a) => a.pubkey)
    );
    if (el.selectAllSafe) el.selectAllSafe.checked = state.selectedPubkeys.size > 0;

    const emptyList = state.accounts.filter((a) => a.category === "empty");
    const frozenList = state.accounts.filter((a) => a.category === "frozen");
    const dustList = state.accounts.filter((a) => a.category === "dust");
    const activeList = state.accounts.filter((a) => a.category === "active");

    const emptyLamports = emptyList.reduce((s, a) => s + a.lamports, 0);
    const frozenLamports = frozenList.reduce((s, a) => s + a.lamports, 0);
    const dustLamports = dustList.reduce((s, a) => s + a.lamports, 0);
    const activeLamports = activeList.reduce((s, a) => s + a.lamports, 0);
    const totalLocked = emptyLamports + frozenLamports + dustLamports + activeLamports;

    const splCount = state.accounts.filter((a) => a.program === "SPL Token").length;
    const t22Count = state.accounts.length - splCount;

    el.statBalance.textContent = formatSol(state.solBalance);
    el.statNetworkMeta.textContent = (state.network === "devnet" ? "Solana Devnet" : "Solana Mainnet Beta") + formatUsd(state.solBalance);
    el.statTotalAccounts.textContent = String(state.accounts.length);
    el.statProgramSplit.textContent = `${splCount} SPL · ${t22Count} Token-2022`;
    el.statReclaimable.textContent = formatSol(emptyLamports);
    el.statEmptyCount.textContent = `${emptyList.length} safe to close${formatUsd(emptyLamports)}${frozenList.length ? ` · ${frozenList.length} frozen skipped` : ""}`;
    el.statTotalLocked.textContent = formatSol(totalLocked);
    el.statSlotMeta.textContent = slot ? `Slot ${slot.toLocaleString("en-US")}` : state.rpcUsed;

    const pct = (val) => (totalLocked > 0 ? Math.round((val / totalLocked) * 100) : 0);
    const pEmpty = pct(emptyLamports);
    const pFrozen = pct(frozenLamports);
    const pDust = pct(dustLamports);
    const pActive = Math.max(0, 100 - pEmpty - pFrozen - pDust);

    el.segEmpty.style.width = `${pEmpty}%`;
    el.segFrozen.style.width = `${pFrozen}%`;
    el.segDust.style.width = `${pDust}%`;
    el.segActive.style.width = `${pActive}%`;

    el.figEmpty.textContent = `Reclaimable: ${formatSol(emptyLamports)} (${pEmpty}%)`;
    el.figFrozen.textContent = `Frozen: ${formatSol(frozenLamports)} (${pFrozen}%)`;
    el.figDust.textContent = `Dust: ${formatSol(dustLamports)} (${pDust}%)`;
    el.figActive.textContent = `Active: ${formatSol(activeLamports)} (${pActive}%)`;

    el.cntAll.textContent = String(state.accounts.length);
    el.cntEmpty.textContent = String(emptyList.length);
    el.cntFrozen.textContent = String(frozenList.length);
    el.cntDust.textContent = String(dustList.length);
    el.cntActive.textContent = String(activeList.length);

    // Render Reference Integrity QA Strip
    el.qaStrip.classList.toggle("qa-strip-fail", !state.qa.pass);
    el.qaBadge.className = `qa-badge ${state.qa.pass ? "qa-pass" : "qa-fail"}`;
    el.qaBadge.textContent = state.qa.pass ? "QA PASS" : "QA ALERT";
    el.qaBatchRef.textContent = `Batch ${state.batchRef}`;
    el.qaOverlap.textContent = `Overlap: ${state.qa.duplicateCount} duplicates`;
    el.qaChain.textContent = `Chain: OPENING -> ${state.qa.lastVoucher} (${state.qa.chainBreaks} breaks)`;
    el.qaVariance.textContent = `Reconciliation: ${state.qa.lamportVariance} lamport variance`;

    renderTable();
    updateSelectionOutputs();
  }

  function getSelectedSafeAccounts() {
    return state.accounts.filter((a) => a.category === "empty" && state.selectedPubkeys.has(a.pubkey));
  }

  function updateSelectionOutputs() {
    const selected = getSelectedSafeAccounts();
    const totalLocked = state.accounts.reduce((s, a) => s + a.lamports, 0);
    const grossLamports = selected.reduce((s, a) => s + a.lamports, 0);
    const txCount = selected.length > 0 ? Math.ceil(selected.length / CLOSES_PER_TX) : 0;
    const feeLamports = txCount * BASE_TX_FEE_LAMPORTS;
    const netLamports = Math.max(0, grossLamports - feeLamports);
    const remainingLocked = Math.max(0, totalLocked - grossLamports);
    const efficiency = grossLamports > 0 ? ((netLamports / grossLamports) * 100).toFixed(2) : "0.00";

    if (el.txMetaBar) {
      el.txMetaBar.textContent =
        `Selected: ${selected.length} safe · Batched: ${txCount} tx (${CLOSES_PER_TX}/tx MTU) · Est. fee: ${(feeLamports / LAMPORTS_PER_SOL).toFixed(6)} SOL · Net: +${formatSol(netLamports)}${formatUsd(netLamports)}`;
    }

    if (el.diffSub) {
      el.diffSub.textContent = `${state.batchRef} -> Simulated Post-Sweep`;
      el.diffClosed.textContent = `Closed: ${selected.length} accounts (${txCount} batched tx)`;
      el.diffReclaimed.textContent = `Net reclaimed: +${formatSol(netLamports)}${formatUsd(netLamports)}`;
      el.diffRemaining.textContent = `Remaining locked: ${formatSol(remainingLocked)}`;
      el.diffEfficiency.textContent = `Recovery efficiency: ${efficiency}%`;
    }

    buildExecutionScript(selected, txCount, feeLamports, netLamports);
  }

  function renderTable() {
    const q = state.search.trim().toLowerCase();
    const rows = state.accounts.filter((a) => {
      if (state.filter !== "all" && a.category !== state.filter) return false;
      if (
        q &&
        !a.pubkey.toLowerCase().includes(q) &&
        !a.mint.toLowerCase().includes(q) &&
        !a.voucherNo.toLowerCase().includes(q) &&
        !(a.symbol && a.symbol.toLowerCase().includes(q))
      ) return false;
      return true;
    });

    if (rows.length === 0) {
      el.ledgerBody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#6E778B;padding:28px;">No token accounts match this filter.</td></tr>`;
      return;
    }

    const clusterSuffix = state.network === "devnet" ? "?cluster=devnet" : "";
    const tagMap = {
      empty: `<span class="status-tag tag-empty">Rent Reclaim</span>`,
      frozen: `<span class="status-tag tag-frozen">Frozen Hold</span>`,
      dust: `<span class="status-tag tag-dust">Dust Hold</span>`,
      active: `<span class="status-tag tag-active">Active Reserve</span>`
    };

    el.ledgerBody.innerHTML = rows.slice(0, 150).map((a) => {
      const safePubkey = escapeHtml(a.pubkey);
      const safeMint = escapeHtml(a.mint);
      const safeSym = a.symbol ? `<span class="mint-sym">${escapeHtml(a.symbol)}</span>` : "";
      const safeProg = escapeHtml(a.program);
      const safeAmt = escapeHtml(a.uiAmountString);
      const safeVoucher = escapeHtml(a.voucherNo);
      const safePrev = escapeHtml(a.prevRef);
      const safeReason = escapeHtml(`${a.voucherType} (${a.accountState})`);
      const deltaMarkup = a.rentDeltaLamports < 0
        ? `<span class="delta-sub">-${(Math.abs(a.rentDeltaLamports) / LAMPORTS_PER_SOL).toFixed(4)}</span>`
        : `<span class="delta-zero">0.0000</span>`;
      const isSafe = a.category === "empty";
      const checked = isSafe && state.selectedPubkeys.has(a.pubkey) ? "checked" : "";
      const checkCell = isSafe
        ? `<input type="checkbox" class="row-check" data-pubkey="${safePubkey}" aria-label="Select ${safeVoucher} for close script" ${checked}>`
        : `<span class="row-check-disabled" title="Excluded: ${safeReason}">—</span>`;
      return `
      <tr>
        <td class="col-check">${checkCell}</td>
        <td class="mono">
          <div class="ref-cell">
            <span class="ref-voucher">${safeVoucher}</span>
            <span class="ref-prev">prev: ${safePrev}</span>
          </div>
        </td>
        <td>${tagMap[a.category]}</td>
        <td class="mono">
          <span class="addr-cell">
            <span>${escapeHtml(shortAddr(a.pubkey))}</span>
            <button type="button" class="copy-mini" data-copy="${safePubkey}">Copy</button>
          </span>
        </td>
        <td class="mono">
          <span class="addr-cell">
            ${safeSym}<span>${escapeHtml(shortAddr(a.mint))}</span>
            <button type="button" class="copy-mini" data-copy="${safeMint}">Copy</button>
          </span>
        </td>
        <td class="col-nowrap">${safeProg}</td>
        <td class="num mono">${safeAmt}</td>
        <td class="num mono">
          ${formatSol(a.lamports)}
          ${deltaMarkup}
        </td>
        <td class="num mono">${formatSol(a.rentAfterLamports)}</td>
        <td class="num">
          <a class="ext-link" href="https://solscan.io/account/${encodeURIComponent(a.pubkey)}${clusterSuffix}" target="_blank" rel="noopener noreferrer">Solscan</a>
        </td>
      </tr>
    `;
    }).join("");
  }

  function buildExecutionScript(selectedList, txCount, feeLamports, netLamports) {
    if (selectedList.length === 0) {
      el.cliCode.textContent = "# No safe empty token accounts selected. Check one or more Rent Reclaim rows above.";
      return;
    }
    const frozenSkipped = state.accounts.filter((a) => a.category === "frozen").length;

    if (state.scriptMode === "web3") {
      const targetList = selectedList.slice(0, 50).map((a) => ({
        voucher: a.voucherNo,
        account: a.pubkey,
        program: a.program === "Token-2022" ? "TOKEN_2022_PROGRAM_ID" : "TOKEN_PROGRAM_ID"
      }));
      const lines = [
        `// RentSweep Batched Reclaim Script | Batch Ref: ${state.batchRef}`,
        `// Wallet: ${state.wallet} | Selected: ${selectedList.length} safe (${txCount} batched tx @ ${CLOSES_PER_TX}/tx MTU)`,
        `// Net Reclaim: +${formatSol(netLamports)} | Est. Fee: ${(feeLamports / LAMPORTS_PER_SOL).toFixed(6)} SOL | Frozen Excluded: ${frozenSkipped}`,
        `import { Connection, Keypair, PublicKey, Transaction, ComputeBudgetProgram, sendAndConfirmTransaction } from "@solana/web3.js";`,
        `import { createCloseAccountInstruction, TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID } from "@solana/spl-token";`,
        ``,
        `const ACCOUNTS = [`,
        ...targetList.map((t) => `  { voucher: "${t.voucher}", pubkey: "${t.account}", programId: ${t.program} },`),
        `];`,
        ``,
        `async function sweep(connection, payer) {`,
        `  for (let i = 0; i < ACCOUNTS.length; i += ${CLOSES_PER_TX}) {`,
        `    const chunk = ACCOUNTS.slice(i, i + ${CLOSES_PER_TX});`,
        `    const tx = new Transaction().add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000 }));`,
        `    for (const item of chunk) {`,
        `      tx.add(createCloseAccountInstruction(new PublicKey(item.pubkey), payer.publicKey, payer.publicKey, [], item.programId));`,
        `    }`,
        `    const sig = await sendAndConfirmTransaction(connection, tx, [payer]);`,
        `    console.log(\`Batch \${i / ${CLOSES_PER_TX} + 1}: closed \${chunk.length} accounts -> \${sig}\`);`,
        `  }`,
        `}`
      ];
      el.cliCode.textContent = lines.join("\n");
      return;
    }

    const header = [
      `# RentSweep Close Script | Batch Ref: ${state.batchRef}`,
      `# Wallet: ${state.wallet} | Slot: ${state.slot || "N/A"} | QA: ${state.qa?.pass ? "PASS (0 overlaps, 0 lamport variance)" : "CHECK REQUIRED"}`,
      `# ${selectedList.length} selected safe empty accounts (~${formatSol(netLamports)} net reclaimable)${frozenSkipped ? ` | ${frozenSkipped} frozen/restricted accounts safely excluded` : ""}`,
      `# Review each command locally before running with solana-cli / spl-token-cli`,
      ""
    ];
    const lines = selectedList.slice(0, 50).map((a) => {
      const progFlag = a.program === "Token-2022" ? " --program-2022" : "";
      return `spl-token close --address ${a.pubkey}${progFlag} # ${a.voucherNo} (prev: ${a.prevRef})`;
    });
    if (selectedList.length > 50) {
      lines.push(`# ... plus ${selectedList.length - 50} more accounts available in CSV export`);
    }
    el.cliCode.textContent = [...header, ...lines].join("\n");
  }

  function exportCsv() {
    if (state.accounts.length === 0) return;
    const headers = [
      "audit_batch_ref",
      "slot",
      "voucher_no",
      "prev_voucher_ref",
      "voucher_type",
      "status",
      "token_account",
      "mint_address",
      "program",
      "token_balance",
      "before_locked_lamports",
      "locked_lamports",
      "reclaim_delta_lamports",
      "after_locked_lamports",
      "after_locked_sol",
      "qa_integrity_pass"
    ];
    const lines = [
      headers.join(","),
      ...state.accounts.map((a) =>
        [
          a.batchRef,
          state.slot || "",
          a.voucherNo,
          a.prevRef,
          a.voucherType,
          a.category,
          a.pubkey,
          a.mint,
          a.program,
          a.uiAmountString,
          a.rentBeforeLamports,
          a.lamports,
          a.rentDeltaLamports,
          a.rentAfterLamports,
          (a.rentAfterLamports / LAMPORTS_PER_SOL).toFixed(6),
          state.qa?.pass ? "PASS" : "FAIL"
        ].join(",")
      )
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rentsweep-${state.batchRef}-${shortAddr(state.wallet).replace("...", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function runAudit(walletRaw, networkOverride) {
    hideBanners();
    const wallet = (walletRaw || "").trim();
    const network = networkOverride || el.networkSelect.value;
    el.networkSelect.value = network;
    el.walletInput.value = wallet;

    if (wallet === "DemoAuditSnapshot") {
      setStatus("live", "Offline audit snapshot");
      await fetchSolPrice();
      const snap = buildDemoSnapshot();
      state.wallet = "DemoWallet7xK9pM2vQ8rN4tL6wB3cF5jH1sD9eA2uZ";
      state.network = network;
      state.solBalance = snap.solBalance;
      state.accounts = snap.accounts;
      state.rpcUsed = snap.rpcUsed;
      showInfo("Loaded an offline 42-account audit snapshot (including 3 frozen zero-balance accounts safely excluded from close commands).");
      renderResults(snap.slot);
      return;
    }

    if (!isValidBase58(wallet)) {
      showError("Enter a valid base58 Solana public key (32 to 44 characters), or load the sample audit snapshot.");
      return;
    }

    el.auditBtn.disabled = true;
    el.auditBtn.textContent = "Auditing...";
    setStatus("busy", `Querying ${network} RPC...`);

    try {
      const [result] = await Promise.all([
        fetchLiveWallet(wallet, network),
        fetchSolPrice()
      ]);
      state.wallet = wallet;
      state.network = network;
      state.solBalance = result.solBalance;
      state.accounts = result.accounts;
      state.rpcUsed = result.rpcUsed;
      setStatus("live", `Synced · ${network}`);
      renderResults(result.slot);
    } catch (err) {
      setStatus("", "RPC unavailable");
      showError(`Public Solana RPC returned an error (${err.message}). Public endpoints sometimes rate-limit browser requests; try Devnet or click "Offline Audit Snapshot" to test the ledger.`);
    } finally {
      el.auditBtn.disabled = false;
      el.auditBtn.textContent = "Run audit";
    }
  }

  el.form.addEventListener("submit", (e) => {
    e.preventDefault();
    runAudit(el.walletInput.value);
  });

  el.sampleBtn.addEventListener("click", () => {
    runAudit("DemoAuditSnapshot", "mainnet");
  });

  if (el.navSampleBtn) {
    el.navSampleBtn.addEventListener("click", () => {
      runAudit("DemoAuditSnapshot", "mainnet");
      el.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (el.toggleRpcBtn && el.customRpcRow) {
    const savedRpc = sessionStorage.getItem("rentsweep_custom_rpc") || "";
    if (savedRpc) {
      el.customRpcInput.value = savedRpc;
      el.customRpcRow.hidden = false;
    }
    el.toggleRpcBtn.addEventListener("click", () => {
      el.customRpcRow.hidden = !el.customRpcRow.hidden;
      if (!el.customRpcRow.hidden) el.customRpcInput.focus();
    });
    el.customRpcInput.addEventListener("input", () => {
      sessionStorage.setItem("rentsweep_custom_rpc", el.customRpcInput.value.trim());
    });
    el.clearRpcBtn.addEventListener("click", () => {
      el.customRpcInput.value = "";
      sessionStorage.removeItem("rentsweep_custom_rpc");
    });
  }

  document.querySelectorAll(".preset-link[data-addr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      runAudit(btn.dataset.addr, btn.dataset.net);
    });
  });

  document.querySelectorAll(".tab-btn").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      state.filter = tab.dataset.filter;
      renderTable();
    });
  });

  el.tableSearch.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderTable();
  });

  el.ledgerBody.addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-mini");
    if (!btn) return;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      const prev = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = prev; }, 1200);
    } catch {
      btn.textContent = "Select";
    }
  });

  el.ledgerBody.addEventListener("change", (e) => {
    const chk = e.target.closest(".row-check");
    if (!chk) return;
    const pubkey = chk.dataset.pubkey;
    if (chk.checked) state.selectedPubkeys.add(pubkey);
    else state.selectedPubkeys.delete(pubkey);
    const totalSafe = state.accounts.filter((a) => a.category === "empty").length;
    if (el.selectAllSafe) el.selectAllSafe.checked = state.selectedPubkeys.size === totalSafe && totalSafe > 0;
    updateSelectionOutputs();
  });

  if (el.selectAllSafe) {
    el.selectAllSafe.addEventListener("change", () => {
      const safeAccounts = state.accounts.filter((a) => a.category === "empty");
      if (el.selectAllSafe.checked) {
        safeAccounts.forEach((a) => state.selectedPubkeys.add(a.pubkey));
      } else {
        state.selectedPubkeys.clear();
      }
      renderTable();
      updateSelectionOutputs();
    });
  }

  if (el.toggleDiffBtn && el.diffStrip) {
    el.toggleDiffBtn.addEventListener("click", () => {
      el.diffStrip.hidden = !el.diffStrip.hidden;
    });
  }

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.scriptMode = btn.dataset.scriptMode;
      if (el.downloadScriptBtn) {
        el.downloadScriptBtn.textContent = state.scriptMode === "web3" ? "Download .mjs" : "Download .sh";
      }
      updateSelectionOutputs();
    });
  });

  if (el.shareLinkBtn) {
    el.shareLinkBtn.addEventListener("click", async () => {
      const targetWallet = state.rpcUsed === "Offline Audit Snapshot" ? "DemoAuditSnapshot" : state.wallet;
      if (!targetWallet) return;
      const url = new URL(window.location.href);
      url.searchParams.set("wallet", targetWallet);
      url.searchParams.set("net", state.network);
      try {
        await navigator.clipboard.writeText(url.toString());
        el.shareLinkBtn.textContent = "Link copied";
        setTimeout(() => { el.shareLinkBtn.textContent = "Copy link"; }, 1400);
      } catch {
        el.shareLinkBtn.textContent = "URL ready";
      }
    });
  }

  if (el.downloadScriptBtn) {
    el.downloadScriptBtn.addEventListener("click", () => {
      const text = el.cliCode.textContent || "";
      if (!text) return;
      const ext = state.scriptMode === "web3" ? "mjs" : "sh";
      const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rentsweep-${state.batchRef || "audit"}.${ext}`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  // Deep-link auto-audit (?wallet=...&net=mainnet|devnet)
  const initialParams = new URLSearchParams(window.location.search);
  const initialWallet = initialParams.get("wallet");
  const initialNet = initialParams.get("net");
  if (initialWallet) {
    runAudit(initialWallet, initialNet === "devnet" ? "devnet" : "mainnet");
  }

  el.exportCsvBtn.addEventListener("click", exportCsv);

  el.cliDrawerBtn.addEventListener("click", () => {
    el.cliPanel.hidden = !el.cliPanel.hidden;
    if (!el.cliPanel.hidden) {
      el.cliPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  el.closeCliBtn.addEventListener("click", () => {
    el.cliPanel.hidden = true;
  });

  el.copyCliBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(el.cliCode.textContent);
      el.copyCliBtn.textContent = "Copied";
      setTimeout(() => { el.copyCliBtn.textContent = "Copy script"; }, 1400);
    } catch {
      el.copyCliBtn.textContent = "Copy manually";
    }
  });
})();
