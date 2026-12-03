import SwiftUI

/// Typography roles from docs/05-design-system.md: New York for big titles, big numbers and
/// quips; SF Pro for everything else. Text styles only, so Dynamic Type always applies.
extension View {
  /// Screen title in New York.
  public func hpLargeTitle() -> some View {
    font(.largeTitle).fontWeight(.semibold).fontDesign(.serif)
  }

  /// Section heading in New York.
  public func hpSectionTitle() -> some View {
    font(.title2).fontWeight(.semibold).fontDesign(.serif)
  }

  /// Big number in New York with fixed-width digits, so values don't jitter while changing.
  public func hpBigNumber(_ style: Font.TextStyle = .largeTitle) -> some View {
    font(.system(style)).fontWeight(.semibold).fontDesign(.serif).monospacedDigit()
  }

  /// Ironic caption in New York italic.
  public func hpQuip(_ style: Font.TextStyle = .body) -> some View {
    font(.system(style)).fontDesign(.serif).italic()
  }
}

#Preview("Typography") {
  VStack(alignment: .leading, spacing: 12) {
    Text(verbatim: "hatePlate").hpLargeTitle()
    Text(verbatim: "Today").hpSectionTitle()
    Text(verbatim: "1 564").hpBigNumber()
    Text(L10n.resource("quip.shattered")).hpQuip()
  }
  .padding()
  .preferredColorScheme(.dark)
}
