import CoreGraphics
import Foundation

/// Plate artwork geometry in a 200 × 200 space, ported 1:1 from `backend/public/plate.js`:
/// wavy rim with a chip at the top right, brush strokes, five sprigs, crack levels 0–4 and six
/// shards for the easter egg. Pure values, so the port is testable without rendering.
public enum PlateGeometry {
  public static let viewBox: CGFloat = 200
  static let center: Double = 100
  static let radius: Double = 90

  /// Polar point: `k` is a fraction of the radius, `degrees` clockwise from 3 o'clock.
  static func point(_ k: Double, _ degrees: Double) -> CGPoint {
    let angle = degrees * .pi / 180
    return CGPoint(x: center + radius * k * cos(angle), y: center + radius * k * sin(angle))
  }

  /// Park–Miller LCG used by the PWA so brush strokes look identical.
  struct Random {
    private var state: Int

    init(seed: Int) { state = seed }

    mutating func next() -> Double {
      state = (state * 16807) % 2_147_483_647
      return Double(state) / 2_147_483_647
    }
  }

  // MARK: Rim and chip

  static let chipFrom: Double = -58
  static let chipTo: Double = -24
  static let chip: [(k: Double, degrees: Double)] = [
    (0.935, -56), (0.88, -53.8), (0.905, -50.6), (0.835, -47.4), (0.86, -42.5), (0.8, -38.6),
    (0.85, -33.2), (0.875, -30.4), (0.935, -26.2),
  ]

  /// 261 rim points from the chip's end all the way round to its start.
  public static let rim: [CGPoint] = {
    let span = 360 - (chipTo - chipFrom)
    return (0...260).map { i in
      let degrees = chipTo + span * Double(i) / 260
      let k = 1 + (1.25 / radius) * cos(degrees * .pi / 180 * 36)
      return point(k, degrees)
    }
  }()

  public static let chipPoints: [CGPoint] = chip.map { point($0.k, $0.degrees) }

  /// Closed plate silhouette: rim followed by the chipped edge.
  public static var outline: [CGPoint] { rim + chipPoints }

  // MARK: Ornament

  public struct BrushStroke: Hashable, Sendable {
    public let from: CGPoint
    public let to: CGPoint
    public let width: Double
    public let opacity: Double
  }

  public static let brushStrokes: [BrushStroke] = {
    var random = Random(seed: 11)
    return (0..<150).map { i in
      let degrees = Double(i) * 2.4 + (random.next() - 0.5) * 0.9
      let from = point(0.865 + random.next() * 0.04, degrees)
      let to = point(0.93 + random.next() * 0.035, degrees)
      let width = 0.7 + random.next() * 0.6
      let opacity = 0.45 + random.next() * 0.4
      return BrushStroke(from: from, to: to, width: width, opacity: opacity)
    }
  }()

  /// Sprig positions (degrees); each sits at 0.775 R, rotated to follow the rim.
  public static let sprigAngles: [Double] = [-120, 0, 60, 120, 180]
  public static let sprigRadius: Double = 0.775
  public static let wellRadius: Double = radius * 0.615

  // MARK: Cracks

  /// Level 0 is always visible; levels 1–4 appear with each tap of the easter egg.
  public static let crackLevels: [[[CGPoint]]] = [
    [[(0.8, -38.6), (0.62, -40), (0.5, -46), (0.36, -40), (0.21, -41)]],
    [[(0.99, 150), (0.82, 155), (0.67, 148), (0.5, 153), (0.35, 146)]],
    [
      [(0.99, 96), (0.83, 101), (0.7, 93), (0.53, 98), (0.31, 91)],
      [(0.7, 93), (0.6, 80), (0.5, 85)],
    ],
    [
      [(0.21, -41), (0.07, -20), (0.1, 120), (0.22, 135), (0.35, 146)],
      [(0.1, 120), (0.2, 100), (0.31, 91)],
    ],
    [
      [(0.99, 214), (0.85, 219), (0.69, 211), (0.55, 217), (0.4, 205), (0.22, 135)],
      [(0.99, 30), (0.85, 34), (0.73, 26), (0.6, 33), (0.45, 27), (0.07, -20)],
    ],
  ].map { level in level.map { polyline in polyline.map { point($0.0, $0.1) } } }

  // MARK: Shards

  public struct Shard: Hashable, Sendable {
    public let polygon: [CGPoint]
    /// Direction the shard flies, degrees.
    public let midDegrees: Double
    /// Rotation pivot.
    public let center: CGPoint
  }

  static let rays: [Double] = [-38, 28, 95, 150, 214, 268]

  public static let shards: [Shard] = rays.indices.map { i in
    let start = rays[i]
    var end = rays[(i + 1) % rays.count]
    if end <= start { end += 360 }
    func ray(_ degrees: Double) -> [(Double, Double)] {
      [
        (0, degrees), (0.25, degrees + 6), (0.45, degrees - 5), (0.65, degrees + 4),
        (0.85, degrees - 3), (1.3, degrees),
      ]
    }
    var polar = ray(start)
    polar += stride(from: start, through: end, by: 6).map { (1.3, $0) }
    polar += ray(end).reversed()
    let mid = (start + end) / 2
    return Shard(polygon: polar.map { point($0.0, $0.1) }, midDegrees: mid, center: point(0.5, mid))
  }

  /// Fly-out offset and spin for shard `index` (PWA 1.2 `hitPlate`), in view-box units.
  public static func flight(ofShard index: Int) -> (dx: Double, dy: Double, degrees: Double) {
    let shard = shards[index]
    let distance = 34 + Double(index % 3) * 10
    let angle = shard.midDegrees * .pi / 180
    let spin = Double(index.isMultiple(of: 2) ? -1 : 1) * (14 + Double(index) * 4)
    return (cos(angle) * distance, sin(angle) * distance + 10, spin)
  }
}
