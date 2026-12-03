import Foundation

/// Weight goal. Raw values match PWA 1.2 storage.
public enum Goal: String, Sendable, Hashable, Codable, CaseIterable {
  case lose
  case maintain
  case gain

  /// Multiplier applied to TDEE (PWA 1.2 `computedNorm`).
  public var energyFactor: Double {
    switch self {
    case .lose: 0.85
    case .maintain: 1
    case .gain: 1.1
    }
  }

  /// Protein per kilogram of body weight (PWA 1.2 `autoProtein`).
  public var proteinPerKg: Double {
    self == .maintain ? 1.6 : 2.0
  }
}
