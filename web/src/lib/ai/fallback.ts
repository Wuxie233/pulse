import {
  DIMENSION_LABELS,
  aiReportSchema,
  type AiReport,
  type Locale,
  type Portfolio,
  type Score,
  type Severity,
} from "@/lib/report/schema";

type Dimension = Score["dimensions"][number];
type Asset = Portfolio["assets"][number];

const DIMENSION_LABELS_ZH: Record<keyof typeof DIMENSION_LABELS, string> = {
  concentration: "集中度",
  liquidity: "流动性",
  depeg: "脱锚 / 预言机",
  protocol: "协议风险",
  approval: "授权",
};

function dimLabel(key: keyof typeof DIMENSION_LABELS, locale: Locale): string {
  return locale === "zh" ? DIMENSION_LABELS_ZH[key] : DIMENSION_LABELS[key];
}

function usd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function sortedAssets(portfolio: Portfolio): Asset[] {
  return [...portfolio.assets].sort((a, b) => b.usdValue - a.usdValue);
}

function topAsset(portfolio: Portfolio): Asset | null {
  return sortedAssets(portfolio)[0] ?? null;
}

function assetShare(portfolio: Portfolio, asset: Asset | null): string {
  if (!asset || portfolio.totalUsd <= 0) return "0%";
  return percent(asset.usdValue / portfolio.totalUsd);
}

function lowestDimensions(score: Score): Dimension[] {
  return [...score.dimensions].sort((a, b) => a.score - b.score);
}

function severityFromDimension(dimension: Dimension | undefined): Severity {
  return dimension?.severity ?? "low";
}

function dimensionByKey(
  score: Score,
  key: keyof typeof DIMENSION_LABELS,
): Dimension | undefined {
  return score.dimensions.find((dimension) => dimension.key === key);
}

function unlimitedApprovals(portfolio: Portfolio): Portfolio["approvals"] {
  return portfolio.approvals.filter((approval) => approval.isUnlimited);
}

function buildConcentrationNote(portfolio: Portfolio, locale: Locale): string {
  const asset = topAsset(portfolio);
  if (!asset) {
    return locale === "zh"
      ? "未读取到任何持仓，本次快照中集中度风险不适用。"
      : "No readable positions were found, so concentration risk is not active in this snapshot.";
  }
  return locale === "zh"
    ? `${asset.symbol} 是最大持仓，占钱包 ${assetShare(portfolio, asset)}，价值 ${usd(asset.usdValue)}。`
    : `${asset.symbol} is the largest position at ${assetShare(portfolio, asset)} of the wallet, worth ${usd(asset.usdValue)}.`;
}

function buildLiquidityNote(portfolio: Portfolio, locale: Locale): string {
  if (portfolio.isEmpty || portfolio.assets.length === 0) {
    return locale === "zh"
      ? "本次快照中没有可退出的持仓。"
      : "There are no readable positions to exit in this snapshot.";
  }
  return locale === "zh"
    ? `${portfolio.assets.length} 个持仓分布在 ${portfolio.protocolCount} 个协议上，为钱包提供了多条退出路径，但流动性仍取决于各个 Mantle 市场。`
    : `${portfolio.assets.length} positions across ${portfolio.protocolCount} protocols give the wallet multiple exit paths, but liquidity still depends on the individual Mantle markets.`;
}

function buildDepegNote(portfolio: Portfolio, locale: Locale): string {
  const pegged = portfolio.assets.filter(
    (asset) => asset.category === "stablecoin" || asset.category === "rwaYield",
  );
  if (pegged.length === 0) {
    return locale === "zh"
      ? "在可读资产中，钱包没有稳定币或 RWA 收益类敞口。"
      : "The wallet has no stablecoin or RWA-yield exposure in the readable asset set.";
  }
  const value = pegged.reduce((sum, asset) => sum + asset.usdValue, 0);
  return locale === "zh"
    ? `${pegged.map((asset) => asset.symbol).join("、")} 构成了 ${usd(value)} 的锚定敏感敞口。`
    : `${pegged.map((asset) => asset.symbol).join(", ")} create ${usd(value)} of peg-sensitive exposure.`;
}

function buildProtocolNote(portfolio: Portfolio, locale: Locale): string {
  if (portfolio.protocolCount === 0) {
    return locale === "zh"
      ? "本次快照中未发现可识别的协议敞口。"
      : "No labelled protocol exposure was found in this snapshot.";
  }
  return locale === "zh"
    ? `可读敞口横跨 ${portfolio.protocolCount} 个可识别协议，降低了对单一协议的依赖。`
    : `Readable exposure spans ${portfolio.protocolCount} labelled protocols, which reduces single-protocol dependence.`;
}

function buildApprovalNote(portfolio: Portfolio, locale: Locale): string {
  const unlimited = unlimitedApprovals(portfolio);
  if (portfolio.approvals.length === 0) {
    return locale === "zh"
      ? "本次快照中未发现未撤销的授权。"
      : "No open approvals were found in this snapshot.";
  }
  if (unlimited.length === 0) {
    return locale === "zh"
      ? `有 ${portfolio.approvals.length} 项授权未撤销，但没有发现无限额度授权。`
      : `${portfolio.approvals.length} approval${portfolio.approvals.length === 1 ? " is" : "s are"} open, with no unlimited allowance flagged.`;
  }
  return locale === "zh"
    ? `有 ${unlimited.length} 项无限额度授权未撤销，涉及 ${unlimited.map((approval) => approval.token).join("、")}。`
    : `${unlimited.length} unlimited approval${unlimited.length === 1 ? " is" : "s are"} open, including ${unlimited.map((approval) => approval.token).join(", ")}.`;
}

function buildSummary(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): string {
  const asset = topAsset(portfolio);
  const approvalCount = unlimitedApprovals(portfolio).length;

  if (portfolio.isEmpty || portfolio.totalUsd === 0) {
    return locale === "zh"
      ? `Pulse 将其判定为「${score.band}」级钱包，确定性评分 ${score.overall}。快照中可读价值很少，主要任务是保持授权和后续存款的安全。`
      : `Pulse reads this as a ${score.band.toLowerCase()} wallet with a deterministic score of ${score.overall}. There is little readable value in the snapshot, so the main job is to keep approvals and future deposits clean.`;
  }

  if (locale === "zh") {
    const concentration = asset
      ? `${asset.symbol} 占 ${assetShare(portfolio, asset)}`
      : "无主导资产";
    const approvalPhrase =
      approvalCount > 0
        ? `仍有 ${approvalCount} 项无限额度授权未撤销`
        : "未发现无限额度授权";
    return `Pulse 给这个钱包确定性评分 ${score.overall}（${score.band}），基于 ${usd(portfolio.totalUsd)} 的可读价值。核心问题是 ${concentration}，${approvalPhrase}。`;
  }

  const concentration = asset
    ? `${asset.symbol} at ${assetShare(portfolio, asset)}`
    : "no dominant asset";
  const approvalPhrase =
    approvalCount > 0
      ? `${approvalCount} unlimited approval${approvalCount === 1 ? "" : "s"} still open`
      : "no unlimited approvals flagged";

  return `Pulse gives this wallet a deterministic ${score.overall} (${score.band}) on ${usd(portfolio.totalUsd)} of readable value. The main story is ${concentration}, with ${approvalPhrase}.`;
}

function concentrationFinding(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): AiReport["findings"][number] | null {
  const asset = topAsset(portfolio);
  if (!asset || portfolio.totalUsd <= 0) return null;
  if (asset.usdValue / portfolio.totalUsd < 0.35) return null;

  if (locale === "zh") {
    return {
      title: "单一持仓主导钱包",
      severity: severityFromDimension(dimensionByKey(score, "concentration")),
      body: `${asset.symbol} 占可读价值的 ${assetShare(portfolio, asset)}。这可能是有意为之，但意味着单个市场或发行方对整个钱包的影响，会超过其他较小持仓所能对冲的范围。`,
      metric: {
        label: `${asset.symbol} 占比`,
        value: assetShare(portfolio, asset),
      },
    };
  }

  return {
    title: "One position leads the wallet",
    severity: severityFromDimension(dimensionByKey(score, "concentration")),
    body: `${asset.symbol} is ${assetShare(portfolio, asset)} of readable value. That may be intentional, but it means one market or issuer can move the whole wallet more than the smaller positions can offset.`,
    metric: {
      label: `${asset.symbol} share`,
      value: assetShare(portfolio, asset),
    },
  };
}

function approvalFinding(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): AiReport["findings"][number] | null {
  const unlimited = unlimitedApprovals(portfolio);
  if (unlimited.length === 0) return null;
  const oldest = [...unlimited].sort(
    (a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0),
  )[0];

  if (locale === "zh") {
    const spender = oldest.spenderLabel
      ? `给 ${oldest.spenderLabel}`
      : "给一个未标注的被授权方";
    const age = oldest.ageDays == null ? "" : `，已存在 ${oldest.ageDays} 天`;
    return {
      title: "存在未撤销的无限额度授权",
      severity: severityFromDimension(dimensionByKey(score, "approval")),
      body: `${oldest.token} 有一项无限额度授权${spender}${age}。一旦该被授权方被攻破，这项授权就是直接的资金风险。`,
      metric: { label: "无限额度授权", value: String(unlimited.length) },
    };
  }

  return {
    title: "Unlimited approval remains open",
    severity: severityFromDimension(dimensionByKey(score, "approval")),
    body: `${oldest.token} has an unlimited allowance${oldest.spenderLabel ? ` to ${oldest.spenderLabel}` : " to an unlabelled spender"}${oldest.ageDays == null ? "" : ` that is ${oldest.ageDays} days old`}. If that spender is compromised, the approval is a direct liability.`,
    metric: { label: "Unlimited approvals", value: String(unlimited.length) },
  };
}

function lowestDimensionFinding(
  score: Score,
  locale: Locale,
): AiReport["findings"][number] {
  const dimension = lowestDimensions(score)[0];
  const label = dimLabel(dimension.key, locale);

  if (locale === "zh") {
    return {
      title: `${label}是最弱的一项`,
      severity: dimension.severity,
      body: `${label}得分 ${dimension.score}/100，在确定性模型中占 ${dimension.weight}% 权重。如果想提升总分，这里是首先要改进的地方。`,
      metric: { label, value: `${dimension.score}/100` },
    };
  }

  return {
    title: `${label} is the weakest score`,
    severity: dimension.severity,
    body: `${label} scores ${dimension.score}/100 and carries a ${dimension.weight}% weight in the deterministic model. This is the first place to improve if you want the overall score to move.`,
    metric: { label, value: `${dimension.score}/100` },
  };
}

function buildFindings(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): AiReport["findings"] {
  return [
    concentrationFinding(portfolio, score, locale),
    approvalFinding(portfolio, score, locale),
    lowestDimensionFinding(score, locale),
  ]
    .filter((finding): finding is AiReport["findings"][number] => finding != null)
    .slice(0, 5);
}

function buildActions(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): AiReport["actions"] {
  const actions: AiReport["actions"] = [];
  const top = topAsset(portfolio);
  const unlimited = unlimitedApprovals(portfolio);
  const zh = locale === "zh";

  if (unlimited.length > 0) {
    actions.push({
      title: zh ? "检查无限额度授权" : "Review unlimited approvals",
      rationale: zh
        ? `从 ${unlimited.map((approval) => approval.token).join("、")} 开始。撤销陈旧的无限额度授权能降低钱包最容易处理的非价格风险。`
        : `Start with ${unlimited.map((approval) => approval.token).join(", ")}. Removing stale unlimited allowances lowers the wallet's easiest non-price risk.`,
      cta: { label: zh ? "在钱包中检查" : "Review in wallet", href: null },
    });
  }

  if (
    top &&
    portfolio.totalUsd > 0 &&
    top.usdValue / portfolio.totalUsd >= 0.35
  ) {
    actions.push({
      title: zh
        ? `为 ${top.symbol} 集中度设上限`
        : `Set a limit for ${top.symbol} concentration`,
      rationale: zh
        ? `${top.symbol} 占可读价值的 ${assetShare(portfolio, top)}。设一个目标上限能给你一个明确的触发点，而不是等到承压时才反应。`
        : `${top.symbol} is ${assetShare(portfolio, top)} of readable value. A target cap gives you a concrete trigger instead of waiting for stress.`,
      cta: null,
    });
  }

  const weakest = lowestDimensions(score)[0];
  const weakLabel = dimLabel(weakest.key, locale);
  actions.push({
    title: zh ? `改进${weakLabel}` : `Improve ${weakLabel.toLowerCase()}`,
    rationale: zh
      ? `${weakLabel}目前为 ${weakest.score}/100，是本报告中最弱的确定性维度。`
      : `${weakLabel} is at ${weakest.score}/100, the weakest deterministic dimension in this report.`,
    cta: null,
  });

  return actions.slice(0, 5);
}

export function buildFallbackNarrative(
  portfolio: Portfolio,
  score: Score,
  locale: Locale = "en",
): AiReport {
  const report: AiReport = {
    summary: buildSummary(portfolio, score, locale),
    findings: buildFindings(portfolio, score, locale),
    actions: buildActions(portfolio, score, locale),
    categoryNotes: {
      concentration: buildConcentrationNote(portfolio, locale),
      liquidity: buildLiquidityNote(portfolio, locale),
      depeg: buildDepegNote(portfolio, locale),
      protocol: buildProtocolNote(portfolio, locale),
      approval: buildApprovalNote(portfolio, locale),
    },
  };

  return aiReportSchema.parse(report);
}
