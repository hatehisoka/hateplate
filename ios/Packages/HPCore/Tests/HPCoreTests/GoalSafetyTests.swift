import Testing

@testable import HPCore

/// Default profile: maintenance (TDEE) 2375.3125 kcal, weight 72 kg.
/// 20% deficit bound = 1900.25, 15% surplus bound = 2731.609…, protein 1.4…2.2 g/kg = 100.8…158.4 g.
struct GoalSafetyTests {
  let profile = Profile.default

  @Test func reasonableSuggestionIsSafe() {
    #expect(GoalSafety.isSafe(GoalSuggestion(goal: .lose, kcal: 2000, proteinG: 140), for: profile))
  }

  @Test(arguments: [(1901, true), (1900, false)])
  func deficitBound(kcal: Int, safe: Bool) {
    let issues = GoalSafety.issues(
      GoalSuggestion(goal: .lose, kcal: kcal, proteinG: 140), for: profile)
    #expect(issues.contains(.deficitOver20Percent) == !safe)
  }

  @Test(arguments: [(2731, true), (2732, false)])
  func surplusBound(kcal: Int, safe: Bool) {
    let issues = GoalSafety.issues(
      GoalSuggestion(goal: .gain, kcal: kcal, proteinG: 140), for: profile)
    #expect(issues.contains(.surplusOver15Percent) == !safe)
  }

  @Test(arguments: [(100, false), (101, true), (158, true), (159, false)])
  func proteinBounds(proteinG: Int, safe: Bool) {
    let issues = GoalSafety.issues(
      GoalSuggestion(goal: .maintain, kcal: 2300, proteinG: proteinG), for: profile)
    #expect(issues.contains(.proteinOutOfRange) == !safe)
  }

  @Test func belowMaleMinimumIsRejected() {
    let issues = GoalSafety.issues(
      GoalSuggestion(goal: .lose, kcal: 1450, proteinG: 140), for: profile)
    #expect(issues.contains(.belowSafeMinimum(1500)))
  }

  /// TDEE 796.8, so 115% of maintenance (916) is below the 1200 floor. The floor must stay
  /// acceptable and the surplus is measured from it (deliberate deviation, see GoalSafety).
  @Test func tinyMaintenanceStillAllowsMinimum() {
    let tiny = Profile(
      sex: .female, ageYears: 80, heightCm: 140, weightKg: 35, activity: .minimal, goal: .maintain)
    #expect(NutritionCalculator.tdee(tiny) < 1200 / 1.15)
    #expect(GoalSafety.isSafe(GoalSuggestion(goal: .maintain, kcal: 1200, proteinG: 60), for: tiny))
    #expect(GoalSafety.isSafe(GoalSuggestion(goal: .gain, kcal: 1380, proteinG: 60), for: tiny))
    #expect(
      GoalSafety.issues(GoalSuggestion(goal: .gain, kcal: 1381, proteinG: 60), for: tiny)
        .contains(.surplusOver15Percent))
  }

  /// A corrupt profile (NaN weight) must not make every comparison silently pass.
  @Test func corruptWeightIsClampedBeforeChecks() {
    var broken = profile
    broken.weightKg = .nan
    let issues = GoalSafety.issues(
      GoalSuggestion(goal: .lose, kcal: 900, proteinG: 140), for: broken)
    #expect(issues.contains(.belowSafeMinimum(1500)))
    #expect(issues.contains(.deficitOver20Percent))
  }

  /// TDEE 1111.8 is below the 1200 floor: the floor itself must stay acceptable.
  @Test func floorAboveMaintenanceIsAccepted() {
    let small = Profile(
      sex: .female, ageYears: 60, heightCm: 150, weightKg: 45, activity: .minimal, goal: .lose)
    #expect(GoalSafety.isSafe(GoalSuggestion(goal: .lose, kcal: 1200, proteinG: 80), for: small))
    #expect(
      GoalSafety.issues(GoalSuggestion(goal: .lose, kcal: 1150, proteinG: 80), for: small)
        .contains(.belowSafeMinimum(1200)))
  }
}
