import Foundation

/// Goals proposed by body analysis (BODY-04). Untrusted until `GoalSafety.issues` is empty.
public struct GoalSuggestion: Sendable, Hashable, Codable {
  public var goal: Goal
  public var kcal: Int
  public var proteinG: Int

  public init(goal: Goal, kcal: Int, proteinG: Int) {
    self.goal = goal
    self.kcal = kcal
    self.proteinG = proteinG
  }
}

public enum GoalSafetyIssue: Sendable, Hashable {
  /// Below 1500 kcal (male) / 1200 kcal (female); carries the minimum.
  case belowSafeMinimum(Int)
  case deficitOver20Percent
  case surplusOver15Percent
  case proteinOutOfRange
}

/// Hard limits for AI goal suggestions (.claude/rules/ai-safety.md). Enforced in code,
/// whatever the prompt or server returned.
public enum GoalSafety {
  public static let maxDeficit = 0.20
  public static let maxSurplus = 0.15
  public static let proteinPerKg: ClosedRange<Double> = 1.4...2.2

  /// Problems with the suggestion for this profile; empty means it may be offered to the user.
  public static func issues(_ suggestion: GoalSuggestion, for profile: Profile) -> [GoalSafetyIssue]
  {
    // Clamped, so weight is finite and ≥ 30 kg and every comparison below is meaningful.
    let profile = profile.clamped()
    var issues: [GoalSafetyIssue] = []
    let minimum = NutritionCalculator.safeMinimumKcal(for: profile.sex)
    let maintenance = NutritionCalculator.tdee(profile)
    let kcal = Double(suggestion.kcal)

    if suggestion.kcal < minimum {
      issues.append(.belowSafeMinimum(minimum))
    }
    if kcal < maintenance * (1 - maxDeficit) {
      issues.append(.deficitOver20Percent)
    }
    // Deliberate deviation from "surplus > 15% of maintenance": when maintenance × 1.15 is
    // below the safe minimum, no goal could satisfy both rules, so the surplus is measured
    // from the minimum instead (pinned by GoalSafetyTests.tinyMaintenanceStillAllowsMinimum).
    if kcal > max(maintenance, Double(minimum)) * (1 + maxSurplus) {
      issues.append(.surplusOver15Percent)
    }
    if !proteinPerKg.contains(Double(suggestion.proteinG) / profile.weightKg) {
      issues.append(.proteinOutOfRange)
    }
    return issues
  }

  public static func isSafe(_ suggestion: GoalSuggestion, for profile: Profile) -> Bool {
    issues(suggestion, for: profile).isEmpty
  }
}
