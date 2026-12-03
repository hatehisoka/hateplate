import Foundation

/// Daily calorie and macro targets shown in the ring and macro cards (ONB-03, PROF-01).
public struct DailyTargets: Sendable, Hashable, Codable {
  public var kcal: Int
  public var proteinG: Int
  public var fatG: Int
  public var carbsG: Int
  /// The calorie target comes from `CustomTargets` rather than the formula.
  public var isCustom: Bool
  /// Custom calories below 1500 (male) / 1200 (female); the UI warns (PROF-03).
  public var isBelowSafeMinimum: Bool

  public init(
    kcal: Int, proteinG: Int, fatG: Int, carbsG: Int,
    isCustom: Bool = false, isBelowSafeMinimum: Bool = false
  ) {
    self.kcal = kcal
    self.proteinG = proteinG
    self.fatG = fatG
    self.carbsG = carbsG
    self.isCustom = isCustom
    self.isBelowSafeMinimum = isBelowSafeMinimum
  }
}
