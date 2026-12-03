import Foundation

/// Daily targets with the Mifflin–St Jeor formula, ported from PWA 1.2 (`backend/public/app.js`,
/// `bmr`, `computedNorm`, `autoProtein`, `macroTargets`). Operation order and rounding are kept
/// identical so imported PWA profiles get the same numbers.
public enum NutritionCalculator {
  /// Basal metabolic rate, kcal/day.
  public static func bmr(_ profile: Profile) -> Double {
    10 * profile.weightKg + 6.25 * Double(profile.heightCm) - 5 * Double(profile.ageYears)
      + (profile.sex == .female ? -161 : 5)
  }

  /// Total daily energy expenditure (maintenance), kcal/day.
  public static func tdee(_ profile: Profile) -> Double {
    bmr(profile) * profile.activity.rawValue
  }

  /// The lowest calorie target the app computes or accepts from AI suggestions.
  public static func safeMinimumKcal(for sex: Sex) -> Int {
    sex == .female ? 1200 : 1500
  }

  /// Formula calorie target, never below the safe minimum, rounded to 10 kcal.
  public static func computedKcal(_ profile: Profile) -> Int {
    let target = max(
      tdee(profile) * profile.goal.energyFactor, Double(safeMinimumKcal(for: profile.sex)))
    return Int(jsRound(target / 10)) * 10
  }

  public static func autoProteinG(_ profile: Profile) -> Int {
    Int(jsRound(profile.weightKg * profile.goal.proteinPerKg))
  }

  /// Targets for the profile; custom calories/protein win when set and positive. The profile
  /// is clamped first, so out-of-range or corrupt values never reach the math.
  public static func targets(for profile: Profile) -> DailyTargets {
    let profile = profile.clamped()
    let customKcal = profile.custom.flatMap { $0.kcal > 0 ? $0.kcal : nil }
    let kcal = customKcal ?? computedKcal(profile)
    let customProtein = profile.custom?.proteinG
    let protein = customProtein ?? autoProteinG(profile)
    let fat = Int(jsRound(max(profile.weightKg * 0.9, Double(kcal) * 0.25 / 9)))
    let carbs = max(0, Int(jsRound(Double(kcal - protein * 4 - fat * 9) / 4)))
    return DailyTargets(
      kcal: kcal, proteinG: protein, fatG: fat, carbsG: carbs,
      isCustom: customKcal != nil,
      isBelowSafeMinimum: kcal < safeMinimumKcal(for: profile.sex))
  }

  /// JavaScript `Math.round` for non-negative inputs: halves round up, never to even.
  static func jsRound(_ value: Double) -> Double {
    value.rounded(.toNearestOrAwayFromZero)
  }
}
