import SwiftUI

/// Macro card: colored dot + name, New York number, "/ target g", 4 pt progress bar.
/// Content sits on a solid surface (no glass); stacks vertically at accessibility sizes.
public struct MacroCard: View {
  private let kind: MacroKind
  private let eatenG: Double
  private let targetG: Double

  public init(kind: MacroKind, eatenG: Double, targetG: Double) {
    self.kind = kind
    self.eatenG = eatenG
    self.targetG = targetG
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack(spacing: 6) {
        Circle()
          .fill(kind.tint)
          .frame(width: 8, height: 8)
        Text(kind.title)
          .font(.subheadline)
          .foregroundStyle(.secondary)
      }
      ViewThatFits(in: .horizontal) {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
          number
          target
        }
        VStack(alignment: .leading, spacing: 2) {
          number
          target
        }
      }
      ProgressBar(fraction: MacroKind.fraction(eatenG: eatenG, targetG: targetG), tint: kind.tint)
    }
    .padding()
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(HPColor.surface, in: .rect(cornerRadius: 16))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(
      Text(
        L10n.resource(
          "macro.a11y \(String(localized: kind.title)) \(grams(eatenG)) \(grams(targetG))")))
  }

  private var number: some View {
    Text(grams(eatenG))
      .hpBigNumber(.title2)
  }

  private var target: some View {
    Text(L10n.resource("macro.target \(grams(targetG))"))
      .font(.subheadline)
      .foregroundStyle(.secondary)
  }

  private func grams(_ value: Double) -> String {
    Int(value.rounded()).formatted()
  }
}

private struct ProgressBar: View {
  let fraction: Double

  let tint: Color

  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  var body: some View {
    Capsule()
      .fill(HPColor.track)
      .frame(height: 4)
      .overlay(alignment: .leading) {
        GeometryReader { proxy in
          Capsule()
            .fill(tint)
            .frame(width: proxy.size.width * fraction)
        }
      }
      .animation(reduceMotion ? nil : .spring, value: fraction)
  }
}

#Preview("Dark", traits: .sizeThatFitsLayout) {
  HStack(spacing: 8) {
    MacroCard(kind: .protein, eatenG: 54, targetG: 115)
    MacroCard(kind: .fat, eatenG: 31, targetG: 66)
    MacroCard(kind: .carbs, eatenG: 140, targetG: 332)
  }
  .frame(width: 390)
  .padding()
  .background(HPColor.background)
  .preferredColorScheme(.dark)
}

#Preview("Light", traits: .sizeThatFitsLayout) {
  MacroCard(kind: .protein, eatenG: 130, targetG: 115)
    .frame(width: 180)
    .padding()
    .background(HPColor.background)
    .preferredColorScheme(.light)
}

#Preview("AX5", traits: .sizeThatFitsLayout) {
  VStack(spacing: 8) {
    ForEach(MacroKind.allCases, id: \.self) { kind in
      MacroCard(kind: kind, eatenG: 54, targetG: 115)
    }
  }
  .frame(width: 390)
  .padding()
  .environment(\.dynamicTypeSize, .accessibility5)
  .preferredColorScheme(.dark)
}
