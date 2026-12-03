import Foundation

/// Activity multiplier applied to BMR. Raw values are the PWA 1.2 factors (`ACTIVITY` in app.js).
public enum ActivityLevel: Double, Sendable, Hashable, Codable, CaseIterable {
  case minimal = 1.2
  case light = 1.375
  case moderate = 1.55
  case high = 1.725
  case veryHigh = 1.9
}
