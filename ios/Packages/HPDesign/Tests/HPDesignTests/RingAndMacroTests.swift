import Testing

@testable import HPDesign

struct RingAndMacroTests {
  @Test func underGoal() {
    let ring = CalorieRingModel(eatenKcal: 816, goalKcal: 2380)
    #expect(abs(ring.progress - 0.342857) < 1e-6)
    #expect(!ring.isOver)
    #expect(ring.centerKcal == 1564)
    #expect(ring.caption == .left)
  }

  @Test func overGoalFillsWholeArc() {
    let ring = CalorieRingModel(eatenKcal: 2500, goalKcal: 2380)
    #expect(ring.isOver)
    #expect(ring.arcFraction == 1)
    #expect(ring.centerKcal == 120)
    #expect(ring.caption == .over)
  }

  @Test func exactlyOnGoalIsNotOver() {
    let ring = CalorieRingModel(eatenKcal: 2380, goalKcal: 2380)
    #expect(!ring.isOver)
    #expect(ring.centerKcal == 0)
  }

  @Test func noGoalOrNegativeInputIsSafe() {
    #expect(CalorieRingModel(eatenKcal: 500, goalKcal: 0).progress == 0)
    #expect(CalorieRingModel(eatenKcal: -50, goalKcal: 2000).arcFraction == 0)
  }

  @Test(arguments: [
    (54.0, 115.0, 54.0 / 115.0),
    (130, 115, 1),
    (10, 0, 0),
    (-5, 100, 0),
  ])
  func macroFraction(eaten: Double, target: Double, expected: Double) {
    #expect(abs(MacroKind.fraction(eatenG: eaten, targetG: target) - expected) < 1e-9)
  }
}
