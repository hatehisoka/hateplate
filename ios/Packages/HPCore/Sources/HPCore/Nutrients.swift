import Foundation

/// Energy and macros. Stored per 100 g (`Per100`); totals are always derived, never stored.
public struct Nutrients: Sendable, Hashable, Codable {
  public var kcal: Double
  public var proteinG: Double
  public var fatG: Double
  public var carbsG: Double

  public init(kcal: Double, proteinG: Double, fatG: Double, carbsG: Double) {
    self.kcal = kcal
    self.proteinG = proteinG
    self.fatG = fatG
    self.carbsG = carbsG
  }

  public static let zero = Nutrients(kcal: 0, proteinG: 0, fatG: 0, carbsG: 0)

  /// Values for `grams` of a food whose per-100 g values are `self` (PWA 1.2 `itemTotals`).
  public func scaled(toGrams grams: Double) -> Nutrients {
    let factor = grams / 100
    return Nutrients(
      kcal: kcal * factor, proteinG: proteinG * factor, fatG: fatG * factor,
      carbsG: carbsG * factor)
  }

  public static func + (lhs: Nutrients, rhs: Nutrients) -> Nutrients {
    Nutrients(
      kcal: lhs.kcal + rhs.kcal, proteinG: lhs.proteinG + rhs.proteinG,
      fatG: lhs.fatG + rhs.fatG, carbsG: lhs.carbsG + rhs.carbsG)
  }
}

/// Nutrients per 100 g of a food.
public typealias Per100 = Nutrients
