import "server-only";

import {
  decodeFunctionData,
  getAddress,
  maxUint256,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { z } from "zod";

import { createPulseAiClient, getNarrativeModel } from "@/lib/ai/client";
import { KNOWN_MANTLE_SPENDERS } from "@/lib/data/approvals";
import { MANTLE_CHAIN_ID, mantleClient } from "@/lib/data/mantle";
import { MANTLE_TOKENS } from "@/lib/data/tokens";
import type { Locale } from "@/lib/report/schema";
import {
  firewallResultSchema,
  type FirewallFact,
  type FirewallInputType,
  type FirewallResult,
  type FirewallTarget,
  type FirewallVerdict,
} from "@/lib/firewall/schema";

const REQUEST_TIMEOUT_MS = 20_000;
const UNLIMITED_THRESHOLD = maxUint256 / BigInt(2);

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const TX_HASH_RE = /^0x[a-fA-F0-9]{64}$/;
const HEX_RE = /^0x(?:[a-fA-F0-9]{2})+$/;

const DANGEROUS_SELECTORS = {
  approve: "0x095ea7b3",
  setApprovalForAll: "0xa22cb465",
  transferFrom: "0x23b872dd",
  permit: "0xd505accf",
  daiPermit: "0x8fcbaf0c",
} as const;

const firewallAbi = parseAbi([
  "function approve(address spender,uint256 amount)",
  "function setApprovalForAll(address operator,bool approved)",
  "function transferFrom(address from,address to,uint256 amount)",
  "function transfer(address to,uint256 amount)",
  "function permit(address owner,address spender,uint256 value,uint256 deadline,uint8 v,bytes32 r,bytes32 s)",
  "function permit(address holder,address spender,uint256 nonce,uint256 expiry,bool allowed,uint8 v,bytes32 r,bytes32 s)",
  "function balanceOf(address owner)",
  "function allowance(address owner,address spender)",
]);

const aiExplanationSchema = z.object({
  title: z.string().min(1),
  explanation: z.string().min(1),
  recommendation: z.string().min(1),
});

type KnownEntity = {
  address: Address;
  label: string;
  token: boolean;
  spender: boolean;
};

type DeterministicAnalysis = {
  verdict: FirewallVerdict;
  title: string;
  explanation: string;
  reason: string;
  recommendation: string;
  target: FirewallTarget;
};

type ParsedInput =
  | { inputType: "address"; value: Address }
  | { inputType: "transaction"; value: Hex }
  | { inputType: "calldata"; value: Hex }
  | { inputType: "unknown"; value: string };

function labels(locale: Locale) {
  const zh = locale === "zh";
  return {
    address: zh ? "地址" : "Address",
    calldata: zh ? "调用数据" : "Calldata",
    chain: zh ? "网络" : "Network",
    contract: zh ? "合约" : "Contract",
    decodedFunction: zh ? "解析函数" : "Decoded function",
    inputType: zh ? "输入类型" : "Input type",
    knownEntity: zh ? "已知对象" : "Known entity",
    selector: zh ? "函数选择器" : "Function selector",
    status: zh ? "交易状态" : "Transaction status",
    to: zh ? "接收地址" : "To",
    txHash: zh ? "交易哈希" : "Transaction hash",
    value: zh ? "原生币金额" : "Native value",
  };
}

function fallbackCopy(
  verdict: FirewallVerdict,
  locale: Locale,
  reason: string,
): Pick<DeterministicAnalysis, "title" | "explanation" | "recommendation"> {
  const zh = locale === "zh";
  if (verdict === "danger") {
    return {
      title: zh ? "危险：签名前停止" : "Danger: stop before signing",
      explanation: zh
        ? `Pulse 的规则层发现高风险交易模式：${reason}`
        : `Pulse's deterministic rules found a high-risk signing pattern: ${reason}`,
      recommendation: zh
        ? "不要签署这笔操作。先确认被授权方、额度和调用来源，必要时换用官方入口。"
        : "Do not sign this action. Verify the spender, amount, and source first, and use the official protocol entry point if needed.",
    };
  }
  if (verdict === "caution") {
    return {
      title: zh ? "谨慎：先核对细节" : "Caution: verify the details",
      explanation: zh
        ? `Pulse 可以读取部分上下文，但仍有需要人工确认的地方：${reason}`
        : `Pulse could read useful context, but there are details to verify: ${reason}`,
      recommendation: zh
        ? "继续前先确认网址、合约地址和授权对象。若你无法解释这次调用，就不要签。"
        : "Before proceeding, confirm the site, contract address, and spender. If you cannot explain the call, do not sign it.",
    };
  }
  return {
    title: zh ? "安全：未发现高风险模式" : "Safe: no high-risk pattern found",
    explanation: zh
      ? `Pulse 没有在这次输入中发现危险授权或代扣模式：${reason}`
      : `Pulse did not find a dangerous approval or transfer pattern in this input: ${reason}`,
    recommendation: zh
      ? "仍请确认你正在访问正确网站，并核对钱包弹窗中的地址和金额。"
      : "Still confirm you are on the right site and that the wallet prompt matches the address and amount you expect.",
  };
}

function parseInput(input: string): ParsedInput {
  const trimmed = input.trim();
  if (!trimmed) return { inputType: "unknown", value: "" };
  if (ADDRESS_RE.test(trimmed)) return { inputType: "address", value: getAddress(trimmed) };
  if (TX_HASH_RE.test(trimmed)) return { inputType: "transaction", value: trimmed as Hex };
  if (HEX_RE.test(trimmed) && trimmed.length >= 10) {
    return { inputType: "calldata", value: trimmed as Hex };
  }
  return { inputType: "unknown", value: trimmed };
}

function findKnownEntity(address: Address | null): KnownEntity | null {
  if (!address) return null;
  const key = address.toLowerCase();
  const token = MANTLE_TOKENS.find((item) => item.address.toLowerCase() === key);
  if (token) {
    return {
      address: token.address,
      label: `${token.symbol} (${token.name})`,
      token: true,
      spender: false,
    };
  }

  const spender = KNOWN_MANTLE_SPENDERS.find(
    (item) => item.address.toLowerCase() === key,
  );
  if (spender) {
    return {
      address: spender.address,
      label: spender.label,
      token: false,
      spender: true,
    };
  }

  return null;
}

function fact(label: string, value: string | number | bigint | boolean | null | undefined): FirewallFact {
  return { label, value: value == null ? "unknown" : String(value) };
}

function baseTarget(inputType: FirewallInputType, normalizedInput: string): FirewallTarget {
  return {
    inputType,
    normalizedInput,
    chainId: MANTLE_CHAIN_ID,
    address: null,
    txHash: null,
    calldata: null,
    knownLabel: null,
    isKnownToken: false,
    isKnownSpender: false,
    isContract: null,
    transactionStatus: null,
    nativeValueWei: null,
    decodedCall: null,
    facts: [],
    riskSignals: [],
  };
}

async function getContractState(address: Address): Promise<boolean | null> {
  try {
    const bytecode = await mantleClient.getCode({ address });
    return Boolean(bytecode && bytecode !== "0x");
  } catch {
    return null;
  }
}

function stringifyArg(value: unknown): string {
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(stringifyArg).join(", ");
  return JSON.stringify(value ?? null);
}

function selectorOf(calldata: Hex): string {
  return calldata.slice(0, 10).toLowerCase();
}

function decodedArguments(functionName: string, args: readonly unknown[] | undefined): FirewallFact[] {
  const names: Record<string, readonly string[]> = {
    approve: ["spender", "amount"],
    setApprovalForAll: ["operator", "approved"],
    transferFrom: ["from", "to", "amount"],
    transfer: ["to", "amount"],
    permit: args?.length === 8
      ? ["holder", "spender", "nonce", "expiry", "allowed", "v", "r", "s"]
      : ["owner", "spender", "value", "deadline", "v", "r", "s"],
    balanceOf: ["owner"],
    allowance: ["owner", "spender"],
  };

  return (args ?? []).map((arg, index) =>
    fact(names[functionName]?.[index] ?? `arg${index}`, stringifyArg(arg)),
  );
}

function decodeCalldata(calldata: Hex) {
  try {
    const decoded = decodeFunctionData({ abi: firewallAbi, data: calldata });
    return {
      selector: selectorOf(calldata),
      functionName: decoded.functionName,
      args: decoded.args ?? [],
      facts: decodedArguments(decoded.functionName, decoded.args),
    };
  } catch {
    const selector = selectorOf(calldata);
    return { selector, functionName: null, args: [], facts: [] };
  }
}

function addressArg(value: unknown): Address | null {
  if (typeof value !== "string" || !ADDRESS_RE.test(value)) return null;
  return getAddress(value);
}

function bigintArg(value: unknown): bigint | null {
  return typeof value === "bigint" ? value : null;
}

function calldataVerdict(
  target: FirewallTarget,
  locale: Locale,
  contractAddress: Address | null = null,
): DeterministicAnalysis {
  const decoded = target.decodedCall;
  const selector = decoded?.selector.toLowerCase() ?? selectorOf(target.calldata as Hex);
  const functionName = decoded?.functionName;
  const args = decodeCalldata(target.calldata as Hex).args;
  const zh = locale === "zh";
  let verdict: FirewallVerdict = "caution";
  let reason = zh
    ? "Pulse 无法确认这个函数选择器的完整语义。"
    : "Pulse could not fully confirm the semantics of this function selector.";

  if (functionName === "approve") {
    const spender = addressArg(args[0]);
    const amount = bigintArg(args[1]);
    const known = findKnownEntity(spender);
    const unlimited = amount != null && amount >= UNLIMITED_THRESHOLD;
    target.knownLabel = known?.label ?? target.knownLabel;
    target.isKnownToken = Boolean(known?.token || target.isKnownToken);
    target.isKnownSpender = Boolean(known?.spender || target.isKnownSpender);
    if (spender) target.facts.push(fact(zh ? "被授权方" : "Spender", spender));
    if (amount != null) target.facts.push(fact(zh ? "授权额度" : "Allowance", amount));

    if (unlimited && !known?.spender) {
      verdict = "danger";
      reason = zh
        ? "这是对未知被授权方的无限 ERC-20 授权。"
        : "This is an unlimited ERC-20 approval to an unknown spender.";
      target.riskSignals.push(zh ? "无限授权" : "Unlimited approval");
      target.riskSignals.push(zh ? "未知被授权方" : "Unknown spender");
    } else if (unlimited) {
      verdict = "caution";
      reason = zh
        ? `这是对已知协议 ${known?.label} 的无限 ERC-20 授权。`
        : `This is an unlimited ERC-20 approval to known protocol ${known?.label}.`;
      target.riskSignals.push(zh ? "无限授权" : "Unlimited approval");
    } else {
      verdict = known?.spender ? "caution" : "caution";
      reason = zh
        ? "这是 ERC-20 授权调用，额度不是无限值，但仍需要核对被授权方。"
        : "This is an ERC-20 approval call. The amount is not unlimited, but the spender still needs verification.";
      target.riskSignals.push(zh ? "授权调用" : "Approval call");
    }
  } else if (functionName === "setApprovalForAll") {
    const operator = addressArg(args[0]);
    const approved = args[1] === true;
    const known = findKnownEntity(operator);
    target.knownLabel = known?.label ?? target.knownLabel;
    target.isKnownSpender = Boolean(known?.spender || target.isKnownSpender);
    if (operator) target.facts.push(fact(zh ? "操作者" : "Operator", operator));
    target.facts.push(fact(zh ? "是否授权全部" : "Approved for all", approved));
    verdict = approved ? "danger" : "safe";
    reason = approved
      ? zh
        ? "这是 NFT 或多资产合约的全部授权，操作者可移动你的整组资产。"
        : "This grants blanket operator access for an NFT or multi-token contract."
      : zh
        ? "这是取消全部授权的调用。"
        : "This appears to revoke blanket operator approval.";
    if (approved) target.riskSignals.push(zh ? "全部授权" : "Approval for all");
  } else if (functionName === "transferFrom") {
    verdict = "danger";
    reason = zh
      ? "这是 transferFrom 调用，会从某个地址转出代币。"
      : "This is a transferFrom call that can move tokens from an address.";
    target.riskSignals.push(zh ? "代扣转账" : "Delegated token transfer");
  } else if (functionName === "permit") {
    const spender = addressArg(args[1]);
    const value = bigintArg(args.length === 8 ? args[4] : args[2]);
    const known = findKnownEntity(spender);
    const allowed = args.length === 8 ? args[4] === true : null;
    const unlimited = value != null && value >= UNLIMITED_THRESHOLD;
    target.knownLabel = known?.label ?? target.knownLabel;
    target.isKnownSpender = Boolean(known?.spender || target.isKnownSpender);
    if (spender) target.facts.push(fact(zh ? "签名被授权方" : "Permit spender", spender));
    if (value != null) target.facts.push(fact(zh ? "签名额度" : "Permit value", value));
    if (allowed != null) target.facts.push(fact(zh ? "允许授权" : "Allowed", allowed));
    verdict = unlimited || allowed === true || !known?.spender ? "danger" : "caution";
    reason = zh
      ? "这是 permit 签名授权，会在不发送普通授权交易的情况下授予花费权限。"
      : "This is a permit signature approval that can grant spending rights without a normal approval transaction.";
    target.riskSignals.push(zh ? "签名授权" : "Permit approval");
    if (unlimited || allowed === true) target.riskSignals.push(zh ? "无限授权" : "Unlimited approval");
  } else if (functionName === "transfer" || functionName === "balanceOf" || functionName === "allowance") {
    verdict = "safe";
    reason = zh
      ? "这是普通转账或只读查询类调用，未发现授权扩大或代扣模式。"
      : "This is a plain transfer or read-style call with no approval expansion or delegated transfer pattern found.";
  } else if (Object.values(DANGEROUS_SELECTORS).includes(selector as typeof DANGEROUS_SELECTORS[keyof typeof DANGEROUS_SELECTORS])) {
    verdict = "danger";
    reason = zh
      ? "函数选择器匹配常见危险授权模式，但参数无法完整解析。"
      : "The selector matches a known dangerous approval pattern, but the arguments could not be fully decoded.";
    target.riskSignals.push(zh ? "危险函数选择器" : "Dangerous function selector");
  }

  if (contractAddress) {
    const knownContract = findKnownEntity(contractAddress);
    target.knownLabel = target.knownLabel ?? knownContract?.label ?? null;
    target.isKnownToken = target.isKnownToken || Boolean(knownContract?.token);
    target.isKnownSpender = target.isKnownSpender || Boolean(knownContract?.spender);
  }

  return { verdict, reason, target, ...fallbackCopy(verdict, locale, reason) };
}

async function analyzeAddress(address: Address, locale: Locale): Promise<DeterministicAnalysis> {
  const l = labels(locale);
  const target = baseTarget("address", address);
  const known = findKnownEntity(address);
  target.address = address;
  target.knownLabel = known?.label ?? null;
  target.isKnownToken = Boolean(known?.token);
  target.isKnownSpender = Boolean(known?.spender);
  target.isContract = await getContractState(address);
  target.facts.push(fact(l.inputType, "address"));
  target.facts.push(fact(l.address, address));
  target.facts.push(fact(l.chain, `Mantle ${MANTLE_CHAIN_ID}`));
  target.facts.push(fact(l.contract, target.isContract));
  if (known) target.facts.push(fact(l.knownEntity, known.label));

  let verdict: FirewallVerdict = "caution";
  let reason = locale === "zh"
    ? "这是一个未知地址。Pulse 已检查链上代码和已知 Mantle 名单，但仍需要确认来源。"
    : "This is an unknown address. Pulse checked bytecode and known Mantle lists, but the source still needs verification.";

  if (known?.token) {
    verdict = "safe";
    reason = locale === "zh"
      ? `该地址是 Pulse 已识别的 Mantle 代币：${known.label}。`
      : `This address is a Pulse-recognized Mantle token: ${known.label}.`;
  } else if (known?.spender) {
    verdict = "caution";
    reason = locale === "zh"
      ? `该地址是已知 Mantle 协议合约：${known.label}。已知不等于可盲签，仍需核对具体调用。`
      : `This address is a known Mantle protocol contract: ${known.label}. Known does not mean blind-sign safe; verify the exact call.`;
  } else if (target.isContract === false) {
    verdict = "caution";
    reason = locale === "zh"
      ? "该地址当前没有合约代码，更像普通账户或尚未部署地址。"
      : "This address currently has no contract bytecode, so it looks like an EOA or undeployed address.";
  } else if (target.isContract === true) {
    verdict = "caution";
    reason = locale === "zh"
      ? "该地址是链上合约，但不在 Pulse 的已知代币或协议名单中。"
      : "This address is an on-chain contract, but it is not in Pulse's known token or protocol list.";
    target.riskSignals.push(locale === "zh" ? "未知合约" : "Unknown contract");
  }

  return { verdict, reason, target, ...fallbackCopy(verdict, locale, reason) };
}

async function analyzeTransaction(hash: Hex, locale: Locale): Promise<DeterministicAnalysis> {
  const l = labels(locale);
  const target = baseTarget("transaction", hash);
  target.txHash = hash;
  target.facts.push(fact(l.inputType, "transaction"));
  target.facts.push(fact(l.txHash, hash));
  target.facts.push(fact(l.chain, `Mantle ${MANTLE_CHAIN_ID}`));

  try {
    const [transaction, receipt] = await Promise.all([
      mantleClient.getTransaction({ hash }),
      mantleClient.getTransactionReceipt({ hash }).catch(() => null),
    ]);
    const transactionTo: Address | null = transaction.to ? getAddress(transaction.to) : null;
    target.address = transactionTo;
    target.nativeValueWei = transaction.value.toString();
    target.transactionStatus = receipt
      ? receipt.status === "success"
        ? "success"
        : "reverted"
      : "pending";
    target.facts.push(fact(l.to, target.address));
    target.facts.push(fact(l.value, transaction.value));
    target.facts.push(fact(l.status, target.transactionStatus));

    if (transaction.input && transaction.input !== "0x" && transaction.input.length >= 10) {
      target.calldata = transaction.input;
      const decoded = decodeCalldata(transaction.input);
      target.decodedCall = {
        selector: decoded.selector,
        functionName: decoded.functionName,
        arguments: decoded.facts,
      };
      target.facts.push(fact(l.selector, decoded.selector));
      if (decoded.functionName) target.facts.push(fact(l.decodedFunction, decoded.functionName));
      target.facts.push(...decoded.facts);
      return calldataVerdict(target, locale, transactionTo);
    }

    const verdict: FirewallVerdict = target.transactionStatus === "reverted" ? "caution" : "safe";
    const reason = target.transactionStatus === "reverted"
      ? locale === "zh"
        ? "交易已回滚，不能视为成功执行。"
        : "The transaction reverted, so it should not be treated as a successful action."
      : locale === "zh"
        ? "交易没有携带可疑调用数据，未发现授权扩大模式。"
        : "The transaction has no suspicious calldata and no approval expansion pattern was found.";
    return { verdict, reason, target, ...fallbackCopy(verdict, locale, reason) };
  } catch {
    const verdict: FirewallVerdict = "caution";
    const reason = locale === "zh"
      ? "Pulse 无法在 Mantle 主网上读取这笔交易，可能是哈希错误、交易未传播或 RPC 暂不可用。"
      : "Pulse could not read this transaction on Mantle mainnet. The hash may be wrong, not propagated, or temporarily unavailable from RPC.";
    target.transactionStatus = "unknown";
    target.riskSignals.push(locale === "zh" ? "无法读取交易" : "Transaction unavailable");
    return { verdict, reason, target, ...fallbackCopy(verdict, locale, reason) };
  }
}

function analyzeCalldata(calldata: Hex, locale: Locale): DeterministicAnalysis {
  const l = labels(locale);
  const target = baseTarget("calldata", calldata);
  const decoded = decodeCalldata(calldata);
  target.calldata = calldata;
  target.decodedCall = {
    selector: decoded.selector,
    functionName: decoded.functionName,
    arguments: decoded.facts,
  };
  target.facts.push(fact(l.inputType, "calldata"));
  target.facts.push(fact(l.selector, decoded.selector));
  if (decoded.functionName) target.facts.push(fact(l.decodedFunction, decoded.functionName));
  target.facts.push(...decoded.facts);
  return calldataVerdict(target, locale);
}

function analyzeUnknown(input: string, locale: Locale): DeterministicAnalysis {
  const target = baseTarget("unknown", input || "empty");
  const verdict: FirewallVerdict = "caution";
  const reason = locale === "zh"
    ? "输入不是有效的 Mantle 地址、交易哈希或 0x 调用数据。"
    : "The input is not a valid Mantle address, transaction hash, or 0x calldata blob.";
  target.riskSignals.push(locale === "zh" ? "无法解析输入" : "Unparseable input");
  return { verdict, reason, target, ...fallbackCopy(verdict, locale, reason) };
}

function completionContent(completion: unknown): string | null {
  const choices = (completion as { choices?: unknown[] }).choices;
  if (!Array.isArray(choices)) return null;
  const first = choices[0] as { message?: { content?: unknown } } | undefined;
  return typeof first?.message?.content === "string" ? first.message.content : null;
}

async function explainWithAi(
  deterministic: DeterministicAnalysis,
  locale: Locale,
): Promise<Pick<FirewallResult, "title" | "explanation" | "recommendation">> {
  const client = createPulseAiClient();
  if (!client) throw new Error("Pulse AI gateway is not configured");
  const model = getNarrativeModel();
  const languageInstruction = locale === "zh"
    ? "Write title, explanation, and recommendation in natural, professional Simplified Chinese. Keep addresses, selectors, token symbols, and protocol names unchanged."
    : "Write title, explanation, and recommendation in clear, professional English.";

  const completion = await client.chat.completions.create(
    {
      model,
      messages: [
        {
          role: "system",
          content: [
            "You are Pulse AI, the explanation layer for a pre-trade firewall on Mantle.",
            "The deterministic engine already set the verdict. You must explain it and must not change or contradict it.",
            languageInstruction,
            "Return strict JSON only with keys: title, explanation, recommendation.",
            "No markdown, no code fences, no extra keys, no citations.",
          ].join("\n"),
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              fixedVerdict: deterministic.verdict,
              deterministicReason: deterministic.reason,
              target: deterministic.target,
            },
            null,
            2,
          ),
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_completion_tokens: 900,
    },
    { timeout: REQUEST_TIMEOUT_MS },
  );

  const content = completionContent(completion);
  if (!content) throw new Error("AI firewall explanation was empty");
  return aiExplanationSchema.parse(JSON.parse(content));
}

async function deterministicAnalyze(input: string, locale: Locale): Promise<DeterministicAnalysis> {
  const parsed = parseInput(input);
  if (parsed.inputType === "address") return analyzeAddress(parsed.value, locale);
  if (parsed.inputType === "transaction") return analyzeTransaction(parsed.value, locale);
  if (parsed.inputType === "calldata") return analyzeCalldata(parsed.value, locale);
  return analyzeUnknown(parsed.value, locale);
}

export async function analyzePretradeInput(
  input: string,
  locale: Locale = "en",
): Promise<FirewallResult> {
  try {
    const deterministic = await deterministicAnalyze(input, locale);
    try {
      const ai = await explainWithAi(deterministic, locale);
      return firewallResultSchema.parse({
        verdict: deterministic.verdict,
        title: ai.title,
        explanation: ai.explanation,
        reason: deterministic.reason,
        target: deterministic.target,
        recommendation: ai.recommendation,
      });
    } catch {
      return firewallResultSchema.parse(deterministic);
    }
  } catch {
    return firewallResultSchema.parse(analyzeUnknown(input, locale));
  }
}

export { DANGEROUS_SELECTORS };
