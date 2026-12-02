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
    // A small person's maintenance can sit below the minimum; measure the surplus from whichever is higher.
    if kcal > max(maintenance, Double(minimum)) * (1 + maxSurplus) {
      issues.append(.surplusOver15Percent)
    }
    guard profile.weightKg > 0 else { return issues + [.proteinOutOfRange] }
    if !proteinPerKg.contains(Double(suggestion.proteinG) / profile.weightKg) {
      issues.append(.proteinOutOfRange)
    }
    return issues
  }

  public static func isSafe(_ suggestion: GoalSuggestion, for profile: Profile) -> Bool {
    issues(suggestion, for: profile).isEmpty
  }
}
