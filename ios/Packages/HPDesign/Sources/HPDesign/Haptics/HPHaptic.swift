import SwiftUI

/// Haptic events from docs/05-design-system.md ("Рух і вібровідгук").
public enum HPHaptic: Hashable, Sendable {
  /// Save, update goals, plate reassembled.
  case success
  /// Ruler tick, segment change.
  case selection
  /// Delete.
  case warning
  case impact(Weight, intensity: Double)

  public enum Weight: Hashable, Sendable {
    case light, medium, heavy
  }

  /// Plate cracks 1→4 go light → heavy; anything else is clamped into that range.
  public static func plateCrack(level: Int) -> HPHaptic {
    switch level {
    case ...1: .impact(.light, intensity: 1)
    case 2: .impact(.medium, intensity: 1)
    case 3: .impact(.heavy, intensity: 0.8)
    default: .impact(.heavy, intensity: 1)
    }
  }

  public static let plateShatter = HPHaptic.impact(.heavy, intensity: 1)
  public static let plateReassembled = HPHaptic.success

  public var sensoryFeedback: SensoryFeedback {
    switch self {
    case .success: .success
    case .selection: .selection
    case .warning: .warning
    case .impact(let weight, let intensity):
      .impact(weight: weight.sensoryWeight, intensity: intensity)
    }
  }
}

extension HPHaptic.Weight {
  var sensoryWeight: SensoryFeedback.Weight {
    switch self {
    case .light: .light
    case .medium: .medium
    case .heavy: .heavy
    }
  }
}

extension View {
  /// Plays `haptic` whenever `trigger` changes.
  public func hpHaptic(_ haptic: HPHaptic, trigger: some Equatable) -> some View {
    sensoryFeedback(haptic.sensoryFeedback, trigger: trigger)
  }
}
