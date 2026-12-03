import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ToolDefinition } from "@/tools/registry";

const inputClass = "w-full rounded-lg border border-[#E5E5E0] bg-white px-3 py-2.5 text-sm text-[#111] outline-none focus:border-accent dark:border-[#333] dark:bg-[#151515] dark:text-[#F0F0EE]";
const buttonClass = "rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent/90 dark:bg-accent-dark";
const secondaryClass = "rounded-lg border border-[#E5E5E0] px-4 py-2.5 text-sm font-medium text-[#555] hover:bg-white dark:border-[#333] dark:text-[#DDD] dark:hover:bg-[#222]";
const panelClass = "rounded-xl border border-[#E5E5E0] bg-[#F9F9F7] p-5 dark:border-[#2A2A2A] dark:bg-[#151515]";
const Field = (props: { label: string; children: React.ReactNode; className?: string }) => <label className={"block space-y-1.5 " + (props.className || "")}><span className="text-xs font-medium text-[#666] dark:text-[#AAA]">{props.label}</span>{props.children}</label>;
const NumberInput = (props: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number }) => <Field label={props.label}><input className={inputClass} type="number" min={props.min ?? 0} max={props.max} step={props.step ?? "any"} value={props.value} onChange={(event) => props.onChange(Number(event.target.value))} /></Field>;
const Result = (props: { label: string; value: string }) => <div className="rounded-lg bg-white p-4 dark:bg-[#202020]"><p className="text-xs text-[#777]">{props.label}</p><p className="mt-1 break-words text-lg font-semibold text-[#111] dark:text-[#F0F0EE]">{props.value}</p></div>;
const inr = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
const fixed = (value: number, digits = 2) => Number.isFinite(value) ? value.toLocaleString("en-IN", { maximumFractionDigits: digits }) : "—";
async function copy(value: string) {
  try { await navigator.clipboard.writeText(value); toast.success("Copied to clipboard."); }
  catch { toast.error("Clipboard access is unavailable in this browser."); }
}

function WordCounter() {
  const [text, setText] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/u).length : 0;
  const characters = [...text].length;
  const noSpaces = [...text.replace(/\s/gu, "")].length;
  const sentences = text.trim() ? (text.match(/[.!?]+(?=\s|$)/gu) || []).length : 0;
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/gu).length : 0;
  return <div className="space-y-4"><textarea className={inputClass + " min-h-56 resize-y"} value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste or type text here…" /><div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Result label="Words" value={String(words)} /><Result label="Characters" value={String(characters)} /><Result label="Characters without spaces" value={String(noSpaces)} /><Result label="Sentences" value={String(sentences)} /><Result label="Paragraphs" value={String(paragraphs)} /><Result label="Reading time" value={words ? Math.max(1, Math.ceil(words / 200)) + " min" : "0 min"} /></div></div>;
}

function secureInt(max: number) {
  if (!Number.isInteger(max) || max < 1) throw new Error("Invalid random range.");
  const buffer = new Uint32Array(1);
  const ceiling = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= ceiling);
  return buffer[0] % max;
}
function PasswordGenerator() {
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [avoid, setAvoid] = useState(true);
  const [password, setPassword] = useState("");
  const build = () => {
    const groups = [
      upper ? (avoid ? "ABCDEFGHJKLMNPQRSTUVWXYZ" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ") : "",
      lower ? (avoid ? "abcdefghijkmnopqrstuvwxyz" : "abcdefghijklmnopqrstuvwxyz") : "",
      digits ? (avoid ? "23456789" : "0123456789") : "",
      symbols ? "!@#$%^&*()-_=+[]{}:,.?" : "",
    ].filter(Boolean);
    if (!groups.length) { toast.error("Select at least one character type."); return; }
    const pool = groups.join("");
    const chars = groups.map((group) => group[secureInt(group.length)]);
    while (chars.length < Math.max(groups.length, Math.min(128, Math.max(4, length)))) chars.push(pool[secureInt(pool.length)]);
    for (let i = chars.length - 1; i > 0; i--) { const j = secureInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
    setPassword(chars.join(""));
  };
  const Check = (props: { label: string; checked: boolean; onChange: (value: boolean) => void }) => <label className="flex items-center gap-2 text-sm text-[#555] dark:text-[#BBB]"><input type="checkbox" checked={props.checked} onChange={(event) => props.onChange(event.target.checked)} />{props.label}</label>;
  return <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><NumberInput label="Length" min={4} max={128} value={length} onChange={setLength} /><div className="grid grid-cols-2 gap-3"><Check label="Uppercase" checked={upper} onChange={setUpper} /><Check label="Lowercase" checked={lower} onChange={setLower} /><Check label="Numbers" checked={digits} onChange={setDigits} /><Check label="Symbols" checked={symbols} onChange={setSymbols} /><Check label="Avoid ambiguous" checked={avoid} onChange={setAvoid} /></div></div><div className="flex gap-2"><button className={buttonClass} onClick={build}>Generate password</button><button className={secondaryClass} disabled={!password} onClick={() => copy(password)}>Copy</button></div>{password && <output className="block break-all rounded-lg bg-white p-4 font-mono text-lg dark:bg-[#202020]">{password}</output>}<p className="text-xs text-[#777]">Generated locally with the browser cryptographic random number generator.</p></div>;
}

function PercentageCalculator() {
  const [mode, setMode] = useState("of");
  const [a, setA] = useState(15);
  const [b, setB] = useState(200);
  let label = "Result";
  let result = 0;
  if (mode === "of") { label = "X% of Y"; result = a * b / 100; }
  if (mode === "is") { label = "X is what percent of Y"; result = b === 0 ? NaN : a / b * 100; }
  if (mode === "change") { label = "Percentage change from X to Y"; result = a === 0 ? NaN : (b - a) / Math.abs(a) * 100; }
  if (mode === "difference") { label = "Percentage difference"; result = a + b === 0 ? NaN : Math.abs(a - b) / ((Math.abs(a) + Math.abs(b)) / 2) * 100; }
  return <div className="space-y-4"><Field label="Calculation"><select className={inputClass} value={mode} onChange={(event) => setMode(event.target.value)}><option value="of">What is X% of Y?</option><option value="is">X is what percent of Y?</option><option value="change">Percent change from X to Y</option><option value="difference">Percent difference between X and Y</option></select></Field><div className="grid gap-4 sm:grid-cols-2"><NumberInput label={mode === "change" || mode === "difference" ? "X / starting value" : "X"} value={a} onChange={setA} /><NumberInput label={mode === "change" || mode === "difference" ? "Y / ending value" : "Y"} value={b} onChange={setB} /></div><Result label={label} value={Number.isFinite(result) ? fixed(result) + (mode === "of" ? "" : "%") : "Enter a non-zero comparison value"} /></div>;
}

function EmiCalculator() {
  const [principal, setPrincipal] = useState(1000000);
  const [annualRate, setAnnualRate] = useState(8.5);
  const [years, setYears] = useState(5);
  const n = Math.max(1, Math.round(years * 12));
  const r = annualRate / 1200;
  const emi = r === 0 ? principal / n : principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  let balance = principal;
  const rows: { month: number; interest: number; paid: number; balance: number }[] = [];
  for (let month = 1; month <= n && month <= 600; month++) {
    const interest = balance * r;
    const paid = Math.min(balance + interest, emi);
    balance = Math.max(0, balance + interest - paid);
    rows.push({ month, interest, paid, balance });
  }
  return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><NumberInput label="Loan amount (₹)" min={1} value={principal} onChange={setPrincipal} /><NumberInput label="Annual interest rate (%)" min={0} value={annualRate} onChange={setAnnualRate} step={0.1} /><NumberInput label="Tenure (years)" min={0.1} max={50} value={years} onChange={setYears} step={0.5} /></div><div className="grid gap-3 sm:grid-cols-3"><Result label="Monthly EMI" value={inr(emi)} /><Result label="Total interest" value={inr(emi * n - principal)} /><Result label="Total repayment" value={inr(emi * n)} /></div><div className="overflow-x-auto rounded-lg border border-[#E5E5E0] dark:border-[#333]"><table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-white dark:bg-[#202020]"><tr>{["Month", "EMI", "Interest", "Principal", "Balance"].map((x) => <th key={x} className="px-3 py-2">{x}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.month} className="border-t border-[#E5E5E0] dark:border-[#333]"><td className="px-3 py-2">{row.month}</td><td className="px-3 py-2">{inr(row.paid)}</td><td className="px-3 py-2">{inr(row.interest)}</td><td className="px-3 py-2">{inr(row.paid - row.interest)}</td><td className="px-3 py-2">{inr(row.balance)}</td></tr>)}</tbody></table></div></div>;
}

function GstCalculator() {
  const [mode, setMode] = useState("exclusive");
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(18);
  const base = mode === "exclusive" ? amount : amount / (1 + rate / 100);
  const tax = mode === "exclusive" ? amount * rate / 100 : amount - base;
  return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><Field label="Amount"><select className={inputClass} value={mode} onChange={(event) => setMode(event.target.value)}><option value="exclusive">Add GST (exclusive)</option><option value="inclusive">Remove GST (inclusive)</option></select></Field><NumberInput label={mode === "exclusive" ? "Price before GST (₹)" : "Price including GST (₹)"} value={amount} onChange={setAmount} min={0} /><Field label="GST rate"><select className={inputClass} value={rate} onChange={(event) => setRate(Number(event.target.value))}>{[0, 5, 12, 18, 28].map((x) => <option key={x} value={x}>{x}%</option>)}</select></Field></div><div className="grid gap-3 sm:grid-cols-3"><Result label="Taxable value" value={inr(base)} /><Result label="GST total" value={inr(tax)} /><Result label={mode === "exclusive" ? "Price including GST" : "Price before GST"} value={inr(mode === "exclusive" ? amount + tax : base)} /></div><p className="text-xs text-[#777]">For an intra-state supply, CGST and SGST are each {fixed(rate / 2)}% ({inr(tax / 2)}). Check the applicable rate for your goods or service.</p></div>;
}

function SipCalculator() {
  const [monthly, setMonthly] = useState(10000);
  const [annualRate, setAnnualRate] = useState(12);
  const [years, setYears] = useState(10);
  const n = Math.max(1, Math.round(years * 12));
  const monthlyRate = annualRate / 1200;
  const invested = monthly * n;
  const future = monthlyRate === 0 ? invested : monthly * ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate);
  return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-3"><NumberInput label="Monthly investment (₹)" min={0} value={monthly} onChange={setMonthly} /><NumberInput label="Expected annual return (%)" min={0} max={100} value={annualRate} onChange={setAnnualRate} step={0.5} /><NumberInput label="Investment period (years)" min={1} max={60} value={years} onChange={setYears} /></div><div className="grid gap-3 sm:grid-cols-3"><Result label="Total invested" value={inr(invested)} /><Result label="Estimated returns" value={inr(future - invested)} /><Result label="Estimated value" value={inr(future)} /></div><p className="text-xs text-[#777]">Estimate assumes end-of-month contributions and a steady monthly-equivalent return. Actual investments can vary and returns are not guaranteed.</p></div>;
}

const UNIT_TABLE: Record<string, Record<string, number>> = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.344, ft: 0.3048, in: 0.0254 },
  Mass: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125 },
  Volume: { L: 1, mL: 0.001, "m³": 1000, "US gal": 3.785411784, cup: 0.2365882365 },
  Area: { "m²": 1, "km²": 1000000, "cm²": 0.0001, hectare: 10000, acre: 4046.8564224, "ft²": 0.09290304 },
};
function UnitConverter() {
  const categories = Object.keys(UNIT_TABLE);
  const [category, setCategory] = useState("Length");
  const units = category === "Temperature" ? ["°C", "°F", "K"] : Object.keys(UNIT_TABLE[category]);
  const [value, setValue] = useState(1);
  const [from, setFrom] = useState("m");
  const [to, setTo] = useState("km");
  const changeCategory = (next: string) => { setCategory(next); const list = next === "Temperature" ? ["°C", "°F", "K"] : Object.keys(UNIT_TABLE[next]); setFrom(list[0]); setTo(list[1] || list[0]); };
  let converted = 0;
  if (category === "Temperature") {
    const celsius = from === "°C" ? value : from === "°F" ? (value - 32) * 5 / 9 : value - 273.15;
    converted = to === "°C" ? celsius : to === "°F" ? celsius * 9 / 5 + 32 : celsius + 273.15;
  } else converted = value * UNIT_TABLE[category][from] / UNIT_TABLE[category][to];
  return (     <div className="space-y-4">       <Field label="Category">         <select className={inputClass} value={category} onChange={(event) => changeCategory(event.target.value)}>           {[...categories, "Temperature"].map((unitCategory) => <option key={unitCategory}>{unitCategory}</option>)}         </select>       </Field>       <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">         <Field label="Value">           <input className={inputClass} type="number" value={value} onChange={(event) => setValue(Number(event.target.value))} />         </Field>         <button className={secondaryClass} onClick={() => { setFrom(to); setTo(from); }}>Swap</button>         <Field label="From">           <select className={inputClass} value={from} onChange={(event) => setFrom(event.target.value)}>             {units.map((unit) => <option key={unit}>{unit}</option>)}           </select>         </Field>       </div>       <Field label="To">         <select className={inputClass} value={to} onChange={(event) => setTo(event.target.value)}>           {units.map((unit) => <option key={unit}>{unit}</option>)}         </select>       </Field>       <Result label="Converted value" value={`${fixed(converted, 8)} ${to}`} />     </div>   );
}

function JsonFormatter() {
  const [source, setSource] = useState('{"name":"ToolForge","ready":true}');
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const transform = (spaces: number) => {
    try { const parsed = JSON.parse(source); setOutput(JSON.stringify(parsed, null, spaces)); setError(""); }
    catch (e) { setOutput(""); setError(e instanceof Error ? e.message : "Invalid JSON."); }
  };
  return <div className="space-y-4"><textarea className={inputClass + " min-h-56 resize-y font-mono"} value={source} onChange={(event) => { setSource(event.target.value); setOutput(""); setError(""); }} spellCheck={false} /><div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={() => transform(2)}>Format JSON</button><button className={secondaryClass} onClick={() => transform(0)}>Minify</button><button className={secondaryClass} onClick={() => { try { JSON.parse(source); setError(""); setOutput("Valid JSON"); } catch (e) { setError(e instanceof Error ? e.message : "Invalid JSON."); setOutput(""); } }}>Validate</button>{output && output !== "Valid JSON" && <button className={secondaryClass} onClick={() => copy(output)}>Copy result</button>}</div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p>}{output && <pre className="max-h-[480px] overflow-auto rounded-lg bg-white p-4 text-xs dark:bg-[#202020]">{output}</pre>}</div>;
}

function Base64Tool() {
  const [mode, setMode] = useState("encode");
  const [source, setSource] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const run = () => {
    try {
      if (mode === "encode") {
        const bytes = new TextEncoder().encode(source); let binary = "";
        for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        setOutput(btoa(binary));
      } else {
        const binary = atob(source.trim()); const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        setOutput(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      }
      setError("");
    } catch { setOutput(""); setError("Input is not valid for this operation."); }
  };
  return <div className="space-y-4"><Field label="Mode"><select className={inputClass} value={mode} onChange={(event) => setMode(event.target.value)}><option value="encode">Text to Base64</option><option value="decode">Base64 to text</option></select></Field><textarea className={inputClass + " min-h-40 resize-y font-mono"} value={source} onChange={(event) => setSource(event.target.value)} placeholder={mode === "encode" ? "Text to encode…" : "Base64 to decode…"} /><button className={buttonClass} onClick={run}>{mode === "encode" ? "Encode" : "Decode"}</button>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}{output && <div className="space-y-2"><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-white p-4 text-sm dark:bg-[#202020]">{output}</pre><button className={secondaryClass} onClick={() => copy(output)}>Copy result</button></div>}</div>;
}

function HashUuid() {
  const [text, setText] = useState("");
  const [algorithm, setAlgorithm] = useState("SHA-256");
  const [digest, setDigest] = useState("");
  const [uuid, setUuid] = useState("");
  const [error, setError] = useState("");
  const hash = async () => {
    try {
      const data = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
      setDigest(Array.from(new Uint8Array(data), (byte) => byte.toString(16).padStart(2, "0")).join(""));
      setError("");
    } catch { setError("Hashing requires a secure browser context (HTTPS or localhost)."); }
  };
  const newUuid = () => {
    if (!crypto.randomUUID) { setError("UUID generation is not supported in this browser."); return; }
    setUuid(crypto.randomUUID()); setError("");
  };
  return <div className="space-y-5"><section className="space-y-3"><h2 className="text-sm font-semibold">SHA hash</h2><textarea className={inputClass + " min-h-28 resize-y"} value={text} onChange={(event) => setText(event.target.value)} placeholder="Text to hash…" /><div className="flex flex-wrap gap-2"><select className={inputClass + " w-40"} value={algorithm} onChange={(event) => setAlgorithm(event.target.value)}><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option></select><button className={buttonClass} onClick={hash}>Generate hash</button></div>{digest && <div className="flex flex-wrap items-center gap-2 break-all rounded-lg bg-white p-3 font-mono text-xs dark:bg-[#202020]"><span className="flex-1">{digest}</span><button className={secondaryClass} onClick={() => copy(digest)}>Copy</button></div>}</section><section className="space-y-3 border-t border-[#E5E5E0] pt-4 dark:border-[#333]"><h2 className="text-sm font-semibold">UUID v4</h2><button className={buttonClass} onClick={newUuid}>Generate UUID</button>{uuid && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 font-mono text-sm dark:bg-[#202020]"><span className="flex-1">{uuid}</span><button className={secondaryClass} onClick={() => copy(uuid)}>Copy</button></div>}</section>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}</div>;
}

function ColorPicker() {
  const [hex, setHex] = useState("#1D9E75");
  const normalized = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#1D9E75";
  const r = parseInt(normalized.slice(1, 3), 16), g = parseInt(normalized.slice(3, 5), 16), b = parseInt(normalized.slice(5, 7), 16);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), delta = max - min;
  const light = (max + min) / 2;
  const sat = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1));
  let hue = 0;
  if (delta) hue = max === rn ? 60 * (((gn - bn) / delta) % 6) : max === gn ? 60 * ((bn - rn) / delta + 2) : 60 * ((rn - gn) / delta + 4);
  if (hue < 0) hue += 360;
  const values = [["HEX", normalized.toUpperCase()], ["RGB", r + ", " + g + ", " + b], ["HSL", Math.round(hue) + "°, " + Math.round(sat * 100) + "%, " + Math.round(light * 100) + "%"]];
  return <div className="space-y-4"><div className="flex flex-wrap items-center gap-4"><input aria-label="Choose a color" type="color" value={normalized} onChange={(event) => setHex(event.target.value)} className="h-16 w-20 cursor-pointer rounded-lg border-0 bg-transparent" /><Field label="HEX"><input className={inputClass} value={hex} onChange={(event) => setHex(event.target.value)} /></Field><div className="h-14 w-14 rounded-xl border border-black/10" style={{ backgroundColor: normalized }} /></div>{values.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 rounded-lg bg-white p-3 dark:bg-[#202020]"><div><p className="text-xs text-[#777]">{label}</p><p className="font-mono text-sm">{value}</p></div><button className={secondaryClass} onClick={() => copy(value)}>Copy</button></div>)}{!/^#[0-9a-fA-F]{6}$/.test(hex) && <p className="text-xs text-red-600">Enter a six-digit HEX value, such as #1D9E75.</p>}</div>;
}

function BasicTool(props: { tool: ToolDefinition }) {
  const slug = props.tool.slug;
  if (slug === "word-counter") return <WordCounter />;
  if (slug === "password-generator") return <PasswordGenerator />;
  if (slug === "color-picker") return <ColorPicker />;
  if (slug === "percentage-calculator") return <PercentageCalculator />;
  if (slug === "emi-calculator") return <EmiCalculator />;
  if (slug === "gst-calculator") return <GstCalculator />;
  if (slug === "sip-calculator") return <SipCalculator />;
  if (slug === "unit-converter") return <UnitConverter />;
  if (slug === "json-formatter") return <JsonFormatter />;
  if (slug === "base64-encoder-decoder") return <Base64Tool />;
  if (slug === "hash-uuid-generator") return <HashUuid />;
  return <p className="text-sm text-[#666]">This tool is not available yet.</p>;
}

export function BasicToolPage(props: { tool: ToolDefinition }) {
  return <div className="space-y-5"><header><a href={"/category/" + props.tool.categorySlug} className="text-xs text-accent">{props.tool.category}</a><h1 className="mt-2 text-2xl font-semibold text-[#111] dark:text-[#F0F0EE]">{props.tool.name}</h1><p className="mt-1 text-sm text-[#666] dark:text-[#AAA]">{props.tool.description}</p></header><section className={panelClass}><BasicTool tool={props.tool} /></section><p className="text-xs text-[#777]">This tool runs entirely in your browser. Nothing you enter is uploaded.</p></div>;
}
