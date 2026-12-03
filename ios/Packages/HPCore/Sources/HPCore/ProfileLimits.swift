import Foundation

/// Input limits for the profile and custom targets, taken from PWA 1.2, except age: adults only
/// (18+, decided 2026-12-03), so a younger age imported from the PWA is raised to 18.
public enum ProfileLimits {
  public static let ageYears: ClosedRange<Int> = 18...100
  public static let heightCm: ClosedRange<Int> = 120...230
  public static let weightKg: ClosedRange<Double> = 30...250
  public static let weightStepKg: Double = 0.1
  public static let customKcal: ClosedRange<Int> = 800...6000
  public static let customProteinG: ClosedRange<Int> = 20...400
  public static let itemGrams: ClosedRange<Double> = 1...3000

  /// Rounds to the 0.1 kg step, then clamps to `weightKg` (PWA 1.2 `clamp(roundTo(n, 1), …)`).
  /// A non-finite weight (corrupt import) becomes the lower bound instead of propagating NaN.
  public static func clampWeight(_ kg: Double) -> Double {
    guard kg.isFinite else { return weightKg.lowerBound }
    return clamp(roundTo(kg, decimals: 1), to: weightKg)
  }

  /// PWA 1.2 `roundTo`: multiplies by 10^decimals so 72.35 → 72.4 (dividing by 0.1 would give 72.3).
  public static func roundTo(_ value: Double, decimals: Int) -> Double {
    let scale = pow(10, Double(decimals))
    return (value * scale).rounded(.toNearestOrAwayFromZero) / scale
  }

  static func clamp<T: Comparable>(_ value: T, to range: ClosedRange<T>) -> T {
    min(max(value, range.lowerBound), range.upperBound)
  }
}
