import Foundation

/// Geometry of a horizontal ruler (UI-03), ported from PWA 1.2 `openRuler`. Tick kinds and
/// labels follow the absolute step index, so weight majors land on whole kilograms.
public struct RulerScale: Hashable, Sendable {
  public enum TickKind: Hashable, Sendable {
    case minor, mid, major
  }

  public let range: ClosedRange<Double>
  public let step: Double
  public let decimals: Int
  public let midEvery: Int?
  public let majorEvery: Int
  public let labelEvery: Int
  /// Distance between ticks, points.
  public let spacing: Double
  /// Ticks per selection haptic: 1 on every tick, 10 on weight so it clicks on whole kilograms.
  public let hapticEvery: Int

  public init(
    range: ClosedRange<Double>, step: Double, decimals: Int, midEvery: Int?, majorEvery: Int,
    labelEvery: Int, spacing: Double, hapticEvery: Int = 1
  ) {
    self.range = range
    self.step = step
    self.decimals = decimals
    self.midEvery = midEvery
    self.majorEvery = majorEvery
    self.labelEvery = labelEvery
    self.spacing = spacing
    self.hapticEvery = hapticEvery
  }

  /// PWA 1.2 `RULERS` presets (limits match `HPCore.ProfileLimits`; age is 18+, the weight
  /// haptic fires on whole kilograms only).
  public static let ageYears = RulerScale(
    range: 18...100, step: 1, decimals: 0, midEvery: nil, majorEvery: 5, labelEvery: 5,
    spacing: 14)
  public static let heightCm = RulerScale(
    range: 120...230, step: 1, decimals: 0, midEvery: 5, majorEvery: 10, labelEvery: 10,
    spacing: 11)
  public static let weightKg = RulerScale(
    range: 30...250, step: 0.1, decimals: 1, midEvery: 5, majorEvery: 10, labelEvery: 10,
    spacing: 9, hapticEvery: 10)

  /// Number of intervals; ticks are `0...lastIndex`.
  public var lastIndex: Int {
    Int(((range.upperBound - range.lowerBound) / step).rounded())
  }

  /// Absolute step index of the lower bound (PWA `base`).
  private var baseIndex: Int {
    Int((range.lowerBound / step).rounded())
  }

  /// Rounds to `decimals` first like PWA 1.2 (`roundTo` before `toIdx`); dividing 72.35 by 0.1
  /// directly would land on 72.3.
  public func index(for value: Double) -> Int {
    let rounded = Self.roundTo(value, decimals: decimals)
    let raw = Int(((rounded - range.lowerBound) / step).rounded(.toNearestOrAwayFromZero))
    return min(max(raw, 0), lastIndex)
  }

  public func value(at index: Int) -> Double {
    let clamped = min(max(index, 0), lastIndex)
    return Self.roundTo(range.lowerBound + Double(clamped) * step, decimals: decimals)
  }

  /// Nearest value on the scale, inside the range.
  public func snapped(_ value: Double) -> Double {
    self.value(at: index(for: value))
  }

  public func tickKind(at index: Int) -> TickKind {
    let absolute = baseIndex + index
    if absolute.isMultiple(of: majorEvery) { return .major }
    if let midEvery, absolute.isMultiple(of: midEvery) { return .mid }
    return .minor
  }

  /// Changes each time the value crosses a haptic tick; use it as the haptic trigger.
  public func hapticStep(for value: Double) -> Int {
    (baseIndex + index(for: value)) / hapticEvery
  }

  public func isLabeled(_ index: Int) -> Bool {
    (baseIndex + index).isMultiple(of: labelEvery)
  }

  /// Index under the center needle for a horizontal scroll offset.
  public func index(forOffset offset: Double) -> Int {
    min(max(Int((offset / spacing).rounded()), 0), lastIndex)
  }

  /// Scroll offset snapped to the nearest tick, inside the scale.
  public func snappedOffset(_ offset: Double) -> Double {
    Double(index(forOffset: offset)) * spacing
  }

  /// PWA 1.2 `roundTo`: scale by 10^decimals so 72.35 → 72.4.
  static func roundTo(_ value: Double, decimals: Int) -> Double {
    let scale = pow(10, Double(decimals))
    return (value * scale).rounded(.toNearestOrAwayFromZero) / scale
  }
}
