import SwiftUI

/// Daily calorie ring: 16 pt round-capped arc in the accent color on a fill track; the whole
/// ring turns orange above the goal. One accessibility element: "Eaten 816 of 2380 kcal".
public struct CalorieRing: View {
  private let model: CalorieRingModel
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  public static let lineWidth: CGFloat = 16

  public init(eatenKcal: Double, goalKcal: Double) {
    model = CalorieRingModel(eatenKcal: eatenKcal, goalKcal: goalKcal)
  }

  public var body: some View {
    ZStack {
      Circle()
        .stroke(HPColor.track, lineWidth: Self.lineWidth)
      Circle()
        .trim(from: 0, to: model.arcFraction)
        .stroke(
          model.isOver ? HPColor.over : HPColor.accent,
          style: StrokeStyle(lineWidth: Self.lineWidth, lineCap: .round)
        )
        .rotationEffect(.degrees(-90))
      VStack(spacing: 2) {
        Text(model.centerKcal, format: .number)
          .hpBigNumber()
          .contentTransition(.numericText())
          .minimumScaleFactor(0.5)
          .lineLimit(1)
        Text(captionText)
          .font(.subheadline)
          .foregroundStyle(.secondary)
      }
      .padding(Self.lineWidth * 1.5)
    }
    .aspectRatio(1, contentMode: .fit)
    .padding(Self.lineWidth / 2)
    .animation(reduceMotion ? .easeInOut(duration: 0.2) : .spring, value: model)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(accessibilityLabelText)
    .accessibilityValue(accessibilityValueText)
  }

  private var captionText: LocalizedStringResource {
    model.caption == .over ? L10n.resource("ring.caption.over") : L10n.resource("ring.caption.left")
  }

  private var accessibilityLabelText: Text {
    let eaten = Int(model.eatenKcal.rounded()).formatted()
    let goal = Int(model.goalKcal.rounded()).formatted()
    return Text(L10n.resource("ring.a11y.label \(eaten) \(goal)"))
  }

  private var accessibilityValueText: Text {
    let center = model.centerKcal.formatted()
    return model.isOver
      ? Text(L10n.resource("ring.a11y.value.over \(center)"))
      : Text(L10n.resource("ring.a11y.value.left \(center)"))
  }
}

#Preview("Dark", traits: .sizeThatFitsLayout) {
  HStack(spacing: 24) {
    CalorieRing(eatenKcal: 816, goalKcal: 2380)
    CalorieRing(eatenKcal: 2620, goalKcal: 2380)
  }
  .frame(width: 420)
  .padding()
  .background(HPColor.background)
  .preferredColorScheme(.dark)
}

#Preview("Light", traits: .sizeThatFitsLayout) {
  CalorieRing(eatenKcal: 0, goalKcal: 2380)
    .frame(width: 220)
    .padding()
    .preferredColorScheme(.light)
}

#Preview("AX5", traits: .sizeThatFitsLayout) {
  CalorieRing(eatenKcal: 1240, goalKcal: 1740)
    .frame(width: 300)
    .padding()
    .environment(\.dynamicTypeSize, .accessibility5)
    .preferredColorScheme(.dark)
}
