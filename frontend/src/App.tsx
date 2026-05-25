import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#a78bfa";

const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "message", type: "string" }, { name: "recipient", type: "address" }, { name: "unlockAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "open", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getCapsule", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "message", type: "string" }, { name: "recipient", type: "address" }, { name: "unlockAt", type: "uint256" }, { name: "opened", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyCreated", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMyReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalCapsules", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (active: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: active ? ACCENT : "#1e2533", color: active ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 },
  tag: (open: boolean) => ({ display: "inline-block", padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: open ? "#065f46" : "#1e2533", color: open ? "#34d399" : "#94a3b8", marginLeft: 8 }),
};

function CapsuleCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCapsule", args: [id] });
  const { writeContract, data: hash } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [creator, title, message, , unlockAt, opened] = data as [string, string, string, string, bigint, boolean, bigint];
  const unlocked = Date.now() / 1000 > Number(unlockAt);
  const date = new Date(Number(unlockAt) * 1000).toLocaleDateString();
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span style={{ fontWeight: 700, fontSize: 16 }}>{title}</span>
          <span style={s.tag(!opened)}>{opened ? "Opened" : unlocked ? "Ready" : "Locked"}</span>
        </div>
        <span style={{ fontSize: 12, color: "#64748b" }}>Unlock: {date}</span>
      </div>
      <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>By {creator.slice(0, 8)}...</div>
      {opened && <div style={{ marginTop: 12, padding: 12, background: "#0f172a", borderRadius: 8, fontSize: 14, color: "#e2e8f0" }}>{message}</div>}
      {!opened && unlocked && (
        <button style={{ ...s.btn, marginTop: 12, opacity: isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "open", args: [id] })} disabled={isLoading}>
          {isLoading ? "Opening..." : "Open Capsule"}
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"create" | "mine" | "received">("create");
  const [title, setTitle] = useState(""); const [message, setMessage] = useState(""); const [recipient, setRecipient] = useState(""); const [unlockDate, setUnlockDate] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: created } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyCreated" });
  const { data: received } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyReceived" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCapsules" });

  const handleCreate = () => {
    if (!title || !message || !unlockDate) return;
    const unlockAt = BigInt(Math.floor(new Date(unlockDate).getTime() / 1000));
    const rec = (recipient || "0x0000000000000000000000000000000000000000") as `0x${string}`;
    writeContract({ address: ADDR, abi: ABI, functionName: "create", args: [title, message, rec, unlockAt] });
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <div style={s.title}>⏳ TimeCapsule</div>
          <div style={{ fontSize: 13, color: "#64748b" }}>Lock messages for the future • {total?.toString() ?? 0} capsules</div>
        </div>
        <ConnectButton />
      </div>
      {!isConnected ? (
        <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to create time capsules</div>
      ) : (
        <>
          <div style={s.tabs}>
            {(["create", "mine", "received"] as const).map(t => <button key={t} style={s.tab(tab === t)} onClick={() => setTab(t)}>{t === "create" ? "Create" : t === "mine" ? `My Created (${(created as bigint[])?.length ?? 0})` : `Received (${(received as bigint[])?.length ?? 0})`}</button>)}
          </div>
          {tab === "create" && (
            <div style={s.card}>
              <label style={s.label}>Title</label>
              <input style={s.input} value={title} onChange={e => setTitle(e.target.value)} placeholder="Capsule title..." />
              <label style={s.label}>Message (hidden until unlock)</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={message} onChange={e => setMessage(e.target.value)} placeholder="Your message to the future..." />
              <label style={s.label}>Recipient address (optional — leave blank for anyone)</label>
              <input style={s.input} value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="0x..." />
              <label style={s.label}>Unlock Date</label>
              <input type="datetime-local" style={s.input} value={unlockDate} onChange={e => setUnlockDate(e.target.value)} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={handleCreate} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Seal Capsule"}
              </button>
            </div>
          )}
          {tab === "mine" && (
            <div>{(created as bigint[])?.length ? (created as bigint[]).map(id => <CapsuleCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No capsules created yet</div>}</div>
          )}
          {tab === "received" && (
            <div>{(received as bigint[])?.length ? (received as bigint[]).map(id => <CapsuleCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No capsules received yet</div>}</div>
          )}
        </>
      )}
    </div>
  );
}
