import CoreGraphics
import Testing

@testable import HPDesign

/// Reference values computed from backend/public/plate.js in Node on 2026-12-02.
struct PlateTests {
  @Test func randomMatchesPWA() {
    var random = PlateGeometry.Random(seed: 11)
    let values = (0..<3).map { _ in random.next() }
    #expect(abs(values[0] - 0.000086090062) < 1e-12)
    #expect(abs(values[1] - 0.446915669575) < 1e-12)
    #expect(abs(values[2] - 0.311658544145) < 1e-12)
  }

  @Test func rimMatchesPWA() {
    #expect(PlateGeometry.rim.count == 261)
    #expect(PlateGeometry.outline.count == 270)
    let first = PlateGeometry.rim[0]
    let last = PlateGeometry.rim[260]
    #expect(abs(first.x - 181.295249) < 1e-5 && abs(first.y - 63.805023) < 1e-5)
    #expect(abs(last.x - 147.897426) < 1e-5 && abs(last.y - 23.348095) < 1e-5)
  }

  @Test func ornamentAndCracks() {
    #expect(PlateGeometry.brushStrokes.count == 150)
    #expect(PlateGeometry.sprigAngles.count == 5)
    #expect(PlateGeometry.crackLevels.count == 5)
  }

  @Test func shardsFlyOutwardAlongTheirMiddle() {
    #expect(PlateGeometry.shards.map(\.midDegrees) == [-5, 61.5, 122.5, 182, 241, 295])
    let flight = PlateGeometry.flight(ofShard: 3)  // 182°, distance 34, odd index spins +
    #expect(flight.dx < -33)
    #expect(flight.degrees == 26)
    #expect(PlateGeometry.flight(ofShard: 0).degrees == -14)
  }

  @Test func eggCracksFourTimesThenShatters() {
    var egg = PlateEggState()
    let events = (0..<5).compactMap { _ in egg.tap() }
    #expect(events == [.crack(1), .crack(2), .crack(3), .crack(4), .shatter])
    #expect(egg.isShattered)
  }

  @Test func tapsWhileShatteredAreIgnored() {
    var egg = PlateEggState()
    for _ in 0..<5 { _ = egg.tap() }
    #expect(egg.tap() == nil)
    #expect(egg.finishReassembly() == .reassembled)
    #expect(egg == PlateEggState())
    #expect(egg.finishReassembly() == nil)
    #expect(egg.tap() == .crack(1))
  }

  @Test func eventHaptics() {
    #expect(PlateEggEvent.crack(1).haptic == .impact(.light, intensity: 1))
    #expect(PlateEggEvent.shatter.haptic == .plateShatter)
    #expect(PlateEggEvent.reassembled.haptic == .success)
  }
}
