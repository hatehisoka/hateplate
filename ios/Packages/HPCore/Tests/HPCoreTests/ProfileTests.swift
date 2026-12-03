import Foundation
import Testing

@testable import HPCore

struct ProfileTests {
  @Test func clampsToLimits() {
    let profile = Profile(
      sex: .female, ageYears: 10, heightCm: 300, weightKg: 300, activity: .light, goal: .lose,
      custom: CustomTargets(kcal: 100, proteinG: 1000)
    ).clamped()
    #expect(profile.ageYears == 18)
    #expect(profile.heightCm == 230)
    #expect(profile.weightKg == 250)
    #expect(profile.custom == CustomTargets(kcal: 800, proteinG: 400))
  }

  /// Adults only: the PWA allowed 14+, a 16-year-old's imported profile becomes 18.
  @Test(arguments: [(16, 18), (17, 18), (18, 18), (101, 100)])
  func ageIsAdultsOnly(input: Int, expected: Int) {
    var profile = Profile.default
    profile.ageYears = input
    #expect(profile.clamped().ageYears == expected)
  }

  @Test(arguments: [(72.34, 72.3), (72.35, 72.4), (29.9, 30.0), (95.5, 95.5)])
  func weightRoundsToTenthOfKilogram(input: Double, expected: Double) {
    #expect(abs(ProfileLimits.clampWeight(input) - expected) < 1e-9)
  }

  @Test func defaultMatchesPWA() {
    #expect(Profile.default.sex == .male)
    #expect(Profile.default.activity.rawValue == 1.375)
    #expect(Profile.default.custom == nil)
  }

  @Test func codableUsesPWARawValues() throws {
    let data = try JSONEncoder().encode(Profile.default)
    let json = try #require(String(data: data, encoding: .utf8))
    #expect(json.contains(#""sex":"m""#))
    #expect(json.contains(#""goal":"maintain""#))
    #expect(json.contains(#""activity":1.375"#))
    #expect(try JSONDecoder().decode(Profile.self, from: data) == .default)
  }
}
