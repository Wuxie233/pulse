import { z } from "zod";

import { addressSchema, localeSchema } from "@/lib/report/schema";

export const firewallVerdictSchema = z.enum(["safe", "caution", "danger"]);
export type FirewallVerdict = z.infer<typeof firewallVerdictSchema>;

export const firewallInputTypeSchema = z.enum([
  "address",
  "transaction",
  "calldata",
  "unknown",
]);
export type FirewallInputType = z.infer<typeof firewallInputTypeSchema>;

export const firewallFactSchema = z.object({
  label: z.string(),
  value: z.string(),
});
export type FirewallFact = z.infer<typeof firewallFactSchema>;

export const decodedCallSchema = z
  .object({
    selector: z.string(),
    functionName: z.string().nullable(),
    arguments: z.array(firewallFactSchema),
  })
  .nullable();

export const firewallTargetSchema = z.object({
  inputType: firewallInputTypeSchema,
  normalizedInput: z.string(),
  chainId: z.number().int(),
  address: addressSchema.nullable().default(null),
  txHash: z.string().nullable().default(null),
  calldata: z.string().nullable().default(null),
  knownLabel: z.string().nullable().default(null),
  isKnownToken: z.boolean().default(false),
  isKnownSpender: z.boolean().default(false),
  isContract: z.boolean().nullable().default(null),
  transactionStatus: z.enum(["success", "reverted", "pending", "unknown"]).nullable().default(null),
  nativeValueWei: z.string().nullable().default(null),
  decodedCall: decodedCallSchema.default(null),
  facts: z.array(firewallFactSchema),
  riskSignals: z.array(z.string()),
});
export type FirewallTarget = z.infer<typeof firewallTargetSchema>;

export const firewallResultSchema = z.object({
  verdict: firewallVerdictSchema,
  title: z.string(),
  explanation: z.string(),
  reason: z.string(),
  target: firewallTargetSchema,
  recommendation: z.string(),
});
export type FirewallResult = z.infer<typeof firewallResultSchema>;

export const pretradeRequestSchema = z.object({
  input: z.string().trim().default(""),
  locale: localeSchema.default("en"),
});
export type PretradeRequest = z.infer<typeof pretradeRequestSchema>;
