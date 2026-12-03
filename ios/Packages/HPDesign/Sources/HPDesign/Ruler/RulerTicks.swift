import SwiftUI

/// One chunk of ruler ticks drawn in a single Canvas: minor 18 pt, mid 28 pt, major 40 pt,
/// with whole-number labels under labeled ticks (PWA 1.2 proportions).
struct RulerTicks: View {
  let scale: RulerScale
  let firstIndex: Int
  let count: Int

  /// Extra width on both sides so labels at chunk edges are not clipped; the caller removes
  /// it from layout with negative padding.
  static let overdraw: CGFloat = 24

  var body: some View {
    Canvas { context, size in
      for offset in 0..<count {
        let index = firstIndex + offset
        let x = CGFloat(offset) * scale.spacing + Self.overdraw
        let kind = scale.tickKind(at: index)
        let rect = CGRect(
          x: x, y: 0, width: kind == .major ? 1.5 : 1, height: Self.height(of: kind))
        context.fill(
          Path(rect),
          with: .style(kind == .minor ? AnyShapeStyle(.tertiary) : AnyShapeStyle(.secondary)))
        if scale.isLabeled(index) {
          let label = Text(Int(scale.value(at: index).rounded()), format: .number)
            .font(.caption2)
            .foregroundStyle(.secondary)
          context.draw(label, at: CGPoint(x: x, y: size.height), anchor: .bottom)
        }
      }
    }
    .accessibilityHidden(true)
  }

  static func height(of kind: RulerScale.TickKind) -> CGFloat {
    switch kind {
    case .minor: 18
    case .mid: 28
    case .major: 40
    }
  }
}

#Preview(traits: .sizeThatFitsLayout) {
  RulerTicks(scale: .heightCm, firstIndex: 0, count: 30)
    .frame(width: 330 + 2 * RulerTicks.overdraw, height: 64)
    .padding()
    .preferredColorScheme(.dark)
}
