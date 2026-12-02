import SwiftUI

/// Protein, fat or carbs, with the design-system color and localized name.
public enum MacroKind: CaseIterable, Hashable, Sendable {
  case protein
  case fat
  case carbs

  public var title: LocalizedStringResource {
    switch self {
    case .protein: L10n.resource("macro.protein")
    case .fat: L10n.resource("macro.fat")
    case .carbs: L10n.resource("macro.carbs")
    }
  }

  public var tint: Color {
    switch self {
    case .protein: HPColor.macroProtein
    case .fat: HPColor.macroFat
    case .carbs: HPColor.macroCarbs
    }
  }

  /// Share of the target reached, clamped to 0…1; 0 when there is no target.
  public static func fraction(eatenG: Double, targetG: Double) -> Double {
    guard targetG > 0 else { return 0 }
    return min(max(eatenG / targetG, 0), 1)
  }
}
