import Foundation

/// What a tap on the easter-egg plate did (UI-06).
public enum PlateEggEvent: Hashable, Sendable {
  /// New crack level, 1…4.
  case crack(Int)
  case shatter
  case reassembled

  public var haptic: HPHaptic {
    switch self {
    case .crack(let level): .plateCrack(level: level)
    case .shatter: .plateShatter
    case .reassembled: .plateReassembled
    }
  }
}

/// Easter egg state machine: four taps add cracks, the fifth shatters the plate; while the
/// shards fly, taps are ignored until `finishReassembly()`.
public struct PlateEggState: Hashable, Sendable {
  public static let maxCrackLevel = 4

  public private(set) var crackLevel = 0
  public private(set) var isShattered = false

  public init() {}

  public mutating func tap() -> PlateEggEvent? {
    guard !isShattered else { return nil }
    if crackLevel < Self.maxCrackLevel {
      crackLevel += 1
      return .crack(crackLevel)
    }
    isShattered = true
    return .shatter
  }

  public mutating func finishReassembly() -> PlateEggEvent? {
    guard isShattered else { return nil }
    self = PlateEggState()
    return .reassembled
  }
}
