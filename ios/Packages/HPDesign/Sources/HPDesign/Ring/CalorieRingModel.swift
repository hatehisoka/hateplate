import Foundation

/// Pure state behind `CalorieRing` (PWA 1.2 ring logic): how much of the arc to draw and what
/// the center number means.
public struct CalorieRingModel: Hashable, Sendable {
  public enum Caption: Hashable, Sendable {
    case left
    case over
  }

  public let eatenKcal: Double
  public let goalKcal: Double

  public init(eatenKcal: Double, goalKcal: Double) {
    self.eatenKcal = max(0, eatenKcal)
    self.goalKcal = max(0, goalKcal)
  }

  /// Eaten / goal; 0 when there is no goal.
  public var progress: Double {
    goalKcal > 0 ? eatenKcal / goalKcal : 0
  }

  /// Visible part of the arc, 0…1.
  public var arcFraction: Double {
    min(progress, 1)
  }

  public var isOver: Bool {
    progress > 1
  }

  /// The number in the center: kcal left, or kcal above the goal.
  public var centerKcal: Int {
    Int(abs(goalKcal - eatenKcal).rounded(.toNearestOrAwayFromZero))
  }

  public var caption: Caption {
    isOver ? .over : .left
  }
}
