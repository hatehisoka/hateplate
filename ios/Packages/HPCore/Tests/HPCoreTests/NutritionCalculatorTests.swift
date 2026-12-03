import Testing

@testable import HPCore

/// Expected values were produced by running the PWA 1.2 functions (`bmr`, `computedNorm`,
/// `autoProtein`, `macroTargets` from backend/public/app.js) in Node on 2026-12-02.
struct NutritionCalculatorTests {
  struct Case: Sendable, CustomTestStringConvertible {
    let name: String
    let profile: Profile
    let expected: DailyTargets
    var testDescription: String { name }
  }

  static let pwaProfiles: [Case] = [
    Case(
      name: "PWA default: male, maintain",
      profile: Profile(
        sex: .male, ageYears: 22, heightCm: 178, weightKg: 72, activity: .light, goal: .maintain),
      expected: DailyTargets(kcal: 2380, proteinG: 115, fatG: 66, carbsG: 332)),
    Case(
      name: "female, lose",
      profile: Profile(
        sex: .female, ageYears: 30, heightCm: 165, weightKg: 60, activity: .moderate, goal: .lose),
      expected: DailyTargets(kcal: 1740, proteinG: 120, fatG: 54, carbsG: 194)),
    Case(
      name: "female, lose, hits the 1200 floor; fat 40.5 rounds up",
      profile: Profile(
        sex: .female, ageYears: 60, heightCm: 150, weightKg: 45, activity: .minimal, goal: .lose),
      expected: DailyTargets(kcal: 1200, proteinG: 90, fatG: 41, carbsG: 118)),
    Case(
      name: "male, gain, fractional weight",
      profile: Profile(
        sex: .male, ageYears: 45, heightCm: 185, weightKg: 95.5, activity: .high, goal: .gain),
      expected: DailyTargets(kcal: 3590, proteinG: 191, fatG: 100, carbsG: 482)),
    Case(
      name: "custom 1400 kcal below the male minimum",
      profile: Profile(
        sex: .male, ageYears: 19, heightCm: 190, weightKg: 80, activity: .veryHigh, goal: .maintain,
        custom: CustomTargets(kcal: 1400)),
      expected: DailyTargets(
        kcal: 1400, proteinG: 128, fatG: 72, carbsG: 60, isCustom: true, isBelowSafeMinimum: true)),
  ]

  @Test("Targets match PWA 1.2", arguments: pwaProfiles)
  func matchesPWA(_ testCase: Case) {
    #expect(NutritionCalculator.targets(for: testCase.profile) == testCase.expected)
  }

  @Test func bmrAndTdee() {
    #expect(NutritionCalculator.bmr(.default) == 1727.5)
    #expect(NutritionCalculator.tdee(.default) == 2375.3125)
  }

  @Test func customKcalOverridesFormulaButNotFloor() {
    var profile = Profile.default
    profile.custom = CustomTargets(kcal: 3610)
    #expect(NutritionCalculator.computedKcal(profile) == 2380)
    #expect(NutritionCalculator.targets(for: profile).kcal == 3610)
  }

  @Test func zeroCustomValuesFallBackToFormula() {
    var profile = Profile.default
    profile.custom = CustomTargets(kcal: 0, proteinG: 0)
    let targets = NutritionCalculator.targets(for: profile)
    #expect(targets.kcal == 2380)
    #expect(targets.proteinG == 115)
    #expect(!targets.isCustom)
  }

  @Test func customProteinIsUsed() {
    var profile = Profile.default
    profile.custom = CustomTargets(kcal: 2000, proteinG: 150)
    let targets = NutritionCalculator.targets(for: profile)
    #expect(targets.proteinG == 150)
    // fat = round(max(64.8, 55.6)) = 65; carbs = round((2000 - 600 - 585) / 4) = 204 (203.75)
    #expect(targets.fatG == 65)
    #expect(targets.carbsG == 204)
  }

  @Test func customValuesAreClampedToLimits() {
    var profile = Profile.default
    profile.custom = CustomTargets(kcal: 100_000, proteinG: 5)
    let targets = NutritionCalculator.targets(for: profile)
    #expect(targets.kcal == 6000)
    #expect(targets.proteinG == 20)
  }

  @Test func corruptWeightDoesNotCrash() {
    var profile = Profile.default
    profile.weightKg = .infinity
    #expect(NutritionCalculator.targets(for: profile).kcal > 0)
  }

  @Test func carbsNeverNegative() {
    var profile = Profile.default
    profile.custom = CustomTargets(kcal: 800, proteinG: 400)
    #expect(NutritionCalculator.targets(for: profile).carbsG == 0)
  }

  @Test(arguments: [(Sex.male, 1500), (Sex.female, 1200)])
  func safeMinimum(sex: Sex, kcal: Int) {
    #expect(NutritionCalculator.safeMinimumKcal(for: sex) == kcal)
  }
}
