import Testing

@testable import HPDesign

struct HapticTests {
  @Test(arguments: [
    (0, HPHaptic.impact(.light, intensity: 1)),
    (1, .impact(.light, intensity: 1)),
    (2, .impact(.medium, intensity: 1)),
    (3, .impact(.heavy, intensity: 0.8)),
    (4, .impact(.heavy, intensity: 1)),
    (9, .impact(.heavy, intensity: 1)),
  ])
  func plateCracksGoLightToHeavy(level: Int, expected: HPHaptic) {
    #expect(HPHaptic.plateCrack(level: level) == expected)
  }

  @Test func plateEndings() {
    #expect(HPHaptic.plateShatter == .impact(.heavy, intensity: 1))
    #expect(HPHaptic.plateReassembled == .success)
  }
}
