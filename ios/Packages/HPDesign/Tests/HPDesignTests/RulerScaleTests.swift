import Testing

@testable import HPDesign

struct RulerScaleTests {
  @Test func weightScaleSize() {
    #expect(RulerScale.weightKg.lastIndex == 2200)
    #expect(RulerScale.heightCm.lastIndex == 110)
    #expect(RulerScale.ageYears.lastIndex == 82)
  }

  @Test func weightValuesAndIndices() {
    let scale = RulerScale.weightKg
    #expect(scale.value(at: 425) == 72.5)
    #expect(scale.index(for: 72.5) == 425)
    #expect(scale.snapped(72.34) == 72.3)
    #expect(scale.snapped(72.35) == 72.4)
    #expect(scale.value(at: 0) == 30)
    #expect(scale.value(at: 2200) == 250)
  }

  @Test(arguments: [(-10.0, 30.0), (400, 250)])
  func valuesClampToRange(input: Double, expected: Double) {
    #expect(RulerScale.weightKg.snapped(input) == expected)
  }

  /// Weight: majors on whole kg (index 0 = 30.0 kg), mids on .5 kg.
  @Test(arguments: [
    (0, RulerScale.TickKind.major), (5, .mid), (10, .major), (3, .minor), (425, .mid),
  ])
  func weightTickKinds(index: Int, kind: RulerScale.TickKind) {
    #expect(RulerScale.weightKg.tickKind(at: index) == kind)
  }

  /// Height starts at 120: index 0 major, 5 → 125 mid; age starts at 14: 15 is the first major.
  @Test func heightAndAgeTickKinds() {
    #expect(RulerScale.heightCm.tickKind(at: 0) == .major)
    #expect(RulerScale.heightCm.tickKind(at: 5) == .mid)
    #expect(RulerScale.heightCm.tickKind(at: 7) == .minor)
    #expect(RulerScale.ageYears.tickKind(at: 0) == .minor)
    #expect(RulerScale.ageYears.tickKind(at: 2) == .major)
    #expect(RulerScale.ageYears.isLabeled(2))
    #expect(!RulerScale.ageYears.isLabeled(0))
  }

  /// Weight clicks only when crossing a whole kilogram, in both directions.
  @Test func weightHapticOnWholeKilograms() {
    let scale = RulerScale.weightKg
    #expect(scale.hapticStep(for: 71.1) == scale.hapticStep(for: 71.9))
    #expect(scale.hapticStep(for: 71.9) != scale.hapticStep(for: 72.0))
    #expect(scale.hapticStep(for: 72.0) == scale.hapticStep(for: 72.9))
  }

  @Test func heightAndAgeHapticOnEveryTick() {
    #expect(RulerScale.heightCm.hapticStep(for: 178) != RulerScale.heightCm.hapticStep(for: 179))
    #expect(RulerScale.ageYears.hapticStep(for: 30) != RulerScale.ageYears.hapticStep(for: 31))
  }

  @Test func offsetsSnapToTicks() {
    let scale = RulerScale.heightCm  // spacing 11
    #expect(scale.index(forOffset: 16) == 1)
    #expect(scale.index(forOffset: 17) == 2)
    #expect(scale.snappedOffset(17) == 22)
    #expect(scale.snappedOffset(-40) == 0)
    #expect(scale.snappedOffset(10_000) == 1210)
  }
}
