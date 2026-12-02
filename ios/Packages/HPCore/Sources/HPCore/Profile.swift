import Foundation

/// User-set daily targets that override the computed ones (PROF-03).
public struct CustomTargets: Sendable, Hashable, Codable {
  public var kcal: Int
  /// `nil` keeps the automatic protein target.
  public var proteinG: Int?

  public init(kcal: Int, proteinG: Int? = nil) {
    self.kcal = kcal
    self.proteinG = proteinG
  }
}

/// Body parameters and goal used to compute daily targets (ONB-02).
public struct Profile: Sendable, Hashable, Codable {
  public var sex: Sex
  public var ageYears: Int
  public var heightCm: Int
  public var weightKg: Double
  public var activity: ActivityLevel
  public var goal: Goal
  public var custom: CustomTargets?

  public init(
    sex: Sex, ageYears: Int, heightCm: Int, weightKg: Double,
    activity: ActivityLevel, goal: Goal, custom: CustomTargets? = nil
  ) {
    self.sex = sex
    self.ageYears = ageYears
    self.heightCm = heightCm
    self.weightKg = weightKg
    self.activity = activity
    self.goal = goal
    self.custom = custom
  }

  /// PWA 1.2 defaults (`defaults().profile`).
  public static let `default` = Profile(
    sex: .male, ageYears: 22, heightCm: 178, weightKg: 72, activity: .light, goal: .maintain)

  /// The profile with every field moved into `ProfileLimits`.
  public func clamped() -> Profile {
    var copy = self
    copy.ageYears = ProfileLimits.clamp(ageYears, to: ProfileLimits.ageYears)
    copy.heightCm = ProfileLimits.clamp(heightCm, to: ProfileLimits.heightCm)
    copy.weightKg = ProfileLimits.clampWeight(weightKg)
    if var custom = copy.custom {
      // 0 (or less) means "not set" and falls back to the formula, so it is not clamped up.
      custom.kcal =
        custom.kcal > 0 ? ProfileLimits.clamp(custom.kcal, to: ProfileLimits.customKcal) : 0
      custom.proteinG = custom.proteinG.flatMap {
        $0 > 0 ? ProfileLimits.clamp($0, to: ProfileLimits.customProteinG) : nil
      }
      copy.custom = custom
    }
    return copy
  }
}
