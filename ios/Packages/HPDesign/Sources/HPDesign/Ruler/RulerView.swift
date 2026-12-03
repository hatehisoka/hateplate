import SwiftUI

/// Ruler input (UI-03), like the Health app: big New York number, horizontal scale under a
/// purple needle, a selection haptic on every tick (whole kilograms on weight), tap the number to type a value.
public struct RulerView: View {
  private let title: LocalizedStringResource
  @Binding private var value: Double
  private let scale: RulerScale
  private let unit: LocalizedStringResource

  @State private var position = ScrollPosition()
  @State private var isEditing = false
  @State private var draft: Double?
  @FocusState private var fieldFocused: Bool
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  /// Ticks drawn per Canvas, so 2,200 weight ticks never become 2,200 views.
  private static let ticksPerChunk = 50
  private static let scaleHeight: CGFloat = 64

  public init(
    title: LocalizedStringResource, value: Binding<Double>, scale: RulerScale,
    unit: LocalizedStringResource
  ) {
    self.title = title
    _value = value
    self.scale = scale
    self.unit = unit
  }

  public var body: some View {
    VStack(spacing: 16) {
      numberRow
      ruler
    }
    .hpHaptic(.selection, trigger: scale.hapticStep(for: value))
    // While typing, VoiceOver must reach the text field itself.
    .accessibilityElement(children: isEditing ? .contain : .ignore)
    .accessibilityLabel(Text(title))
    .accessibilityValue(Text(verbatim: "\(formatted(value)) \(String(localized: unit))"))
    .accessibilityHint(Text(L10n.resource("ruler.hint")))
    .accessibilityAdjustableAction { direction in
      let index = scale.index(for: value)
      switch direction {
      case .increment: commit(scale.value(at: index + 1))
      case .decrement: commit(scale.value(at: index - 1))
      @unknown default: break
      }
    }
    .accessibilityAction(named: Text(L10n.resource("ruler.edit"))) { beginEditing() }
  }

  // MARK: Number

  private var numberRow: some View {
    HStack(alignment: .firstTextBaseline, spacing: 6) {
      if isEditing {
        TextField(value: $draft, format: .number.precision(.fractionLength(0...scale.decimals))) {
          Text(title)
        }
        .focused($fieldFocused)
        .multilineTextAlignment(.center)
        .hpBigNumber()
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .onSubmit(endEditing)
        #if os(iOS)
          .keyboardType(scale.decimals > 0 ? .decimalPad : .numberPad)
          .toolbar {
            ToolbarItemGroup(placement: .keyboard) {
              Spacer()
              Button(L10n.string("ruler.done"), action: endEditing)
            }
          }
        #endif
      } else {
        Button(action: beginEditing) {
          Text(formatted(value))
            .hpBigNumber()
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .contentTransition(.numericText(value: value))
        }
        .buttonStyle(.plain)
      }
      Text(unit)
        .font(.title3)
        .foregroundStyle(.secondary)
    }
    .frame(minHeight: 44)
  }

  private func beginEditing() {
    draft = value
    isEditing = true
    fieldFocused = true
  }

  private func endEditing() {
    if let draft { commit(draft) }
    isEditing = false
    fieldFocused = false
  }

  private func commit(_ newValue: Double) {
    value = scale.snapped(newValue)
    withAnimation(reduceMotion ? nil : .snappy) {
      position.scrollTo(x: Double(scale.index(for: value)) * scale.spacing)
    }
  }

  private func formatted(_ number: Double) -> String {
    number.formatted(.number.precision(.fractionLength(scale.decimals)))
  }

  // MARK: Scale

  private var ruler: some View {
    GeometryReader { proxy in
      let half = proxy.size.width / 2
      ScrollView(.horizontal) {
        LazyHStack(spacing: 0) {
          Color.clear.frame(width: half)
          ForEach(chunkStarts, id: \.self) { start in
            RulerTicks(scale: scale, firstIndex: start, count: chunkCount(from: start))
              .frame(
                width: chunkWidth(from: start) + 2 * RulerTicks.overdraw, height: Self.scaleHeight
              )
              .padding(.horizontal, -RulerTicks.overdraw)
          }
          Color.clear.frame(width: half)
        }
        .scrollTargetLayout()
      }
      .scrollIndicators(.hidden)
      .scrollPosition($position)
      .scrollTargetBehavior(RulerSnapBehavior(scale: scale))
      .onScrollGeometryChange(for: Double.self) { geometry in
        geometry.contentOffset.x + geometry.contentInsets.leading
      } action: { _, offset in
        let snapped = scale.value(at: scale.index(forOffset: offset))
        if !isEditing, snapped != value { value = snapped }
      }
      .overlay {
        Capsule()
          .fill(HPColor.accent)
          .frame(width: 3, height: Self.scaleHeight)
          .allowsHitTesting(false)
      }
      .onAppear {
        position.scrollTo(x: Double(scale.index(for: value)) * scale.spacing)
      }
    }
    .frame(height: Self.scaleHeight)
  }

  private var chunkStarts: [Int] {
    Array(stride(from: 0, through: scale.lastIndex, by: Self.ticksPerChunk))
  }

  private func chunkCount(from start: Int) -> Int {
    min(Self.ticksPerChunk, scale.lastIndex - start + 1)
  }

  /// The last chunk is one spacing narrower: the final tick sits on its leading edge.
  private func chunkWidth(from start: Int) -> CGFloat {
    let isLast = start + Self.ticksPerChunk > scale.lastIndex
    let ticks = isLast ? chunkCount(from: start) - 1 : chunkCount(from: start)
    return CGFloat(max(ticks, 0)) * scale.spacing + (isLast ? 1 : 0)
  }
}

/// Snaps a fling to the nearest tick.
struct RulerSnapBehavior: ScrollTargetBehavior {
  let scale: RulerScale

  func updateTarget(_ target: inout ScrollTarget, context: TargetContext) {
    target.rect.origin.x = scale.snappedOffset(target.rect.origin.x)
  }
}

private struct RulerPreview: View {
  @State var weight = 72.5
  @State var height = 178.0

  var body: some View {
    VStack(spacing: 40) {
      RulerView(title: .verbatim("Weight"), value: $weight, scale: .weightKg, unit: .verbatim("kg"))
      RulerView(title: .verbatim("Height"), value: $height, scale: .heightCm, unit: .verbatim("cm"))
    }
    .padding(.vertical)
    .background(HPColor.background)
  }
}

extension LocalizedStringResource {
  /// Preview-only labels: built from a `String`, so Xcode doesn't extract them into the catalog.
  fileprivate static func verbatim(_ text: String) -> LocalizedStringResource {
    LocalizedStringResource(stringLiteral: text)
  }
}

#Preview("Dark") {
  RulerPreview().preferredColorScheme(.dark)
}

#Preview("Light") {
  RulerPreview().preferredColorScheme(.light)
}

#Preview("AX5") {
  RulerPreview()
    .environment(\.dynamicTypeSize, .accessibility5)
    .preferredColorScheme(.dark)
}
