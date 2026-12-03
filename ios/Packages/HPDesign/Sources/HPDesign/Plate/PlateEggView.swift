import SwiftUI

/// Easter-egg plate (UI-06): each tap adds a crack with a growing impact haptic; the fifth tap
/// shatters it into six shards that fly out and come back in 1.5 s. `onShatter` lets the caller
/// show `Toast.shattered`. Reduce Motion replaces the shake and flight with a short fade.
/// Give it at least 44 × 44 pt so it stays an easy tap target.
public struct PlateEggView: View {
  private let onShatter: () -> Void

  @State private var state = PlateEggState()
  @State private var lastEvent: PlateEggEvent?
  @State private var eventCount = 0
  @State private var shake = 0.0
  @State private var shardsOut = false
  @State private var opacity = 1.0
  @State private var animation: Task<Void, Never>?
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  private static let flyOut = Duration.milliseconds(570)
  private static let flyBack = Duration.milliseconds(930)

  public init(onShatter: @escaping () -> Void = {}) {
    self.onShatter = onShatter
  }

  public var body: some View {
    Button(action: tap) {
      ZStack {
        if state.isShattered {
          shardsLayer
        } else {
          PlateArtwork(crackLevel: state.crackLevel)
            .rotationEffect(.degrees(shake * 3))
            .scaleEffect(1 - abs(shake) * 0.03)
        }
      }
      .aspectRatio(1, contentMode: .fit)
      .opacity(opacity)
      .contentShape(.circle)
    }
    .buttonStyle(.plain)
    .accessibilityLabel(Text(L10n.resource("plate.a11y.label")))
    .accessibilityAddTraits(.isImage)
    .onDisappear(perform: reset)
    .sensoryFeedback(trigger: eventCount) { _, _ in lastEvent?.haptic.sensoryFeedback }
  }

  private var shardsLayer: some View {
    GeometryReader { proxy in
      let unit = min(proxy.size.width, proxy.size.height) / PlateGeometry.viewBox
      ZStack {
        ForEach(PlateGeometry.shards.indices, id: \.self) { index in
          let shard = PlateGeometry.shards[index]
          let flight = PlateGeometry.flight(ofShard: index)
          PlateArtwork(crackLevel: PlateEggState.maxCrackLevel)
            .clipShape(ShardShape(polygon: shard.polygon))
            .rotationEffect(
              .degrees(shardsOut ? flight.degrees : 0),
              anchor: UnitPoint(
                x: shard.center.x / PlateGeometry.viewBox,
                y: shard.center.y / PlateGeometry.viewBox)
            )
            .offset(
              x: shardsOut ? flight.dx * unit : 0,
              y: shardsOut ? flight.dy * unit : 0)
        }
      }
    }
  }

  private func tap() {
    guard let event = state.tap() else { return }
    emit(event)
    switch event {
    case .crack(let level):
      guard !reduceMotion else { return }
      let direction: Double = level.isMultiple(of: 2) ? -1 : 1
      animation?.cancel()
      animation = Task { @MainActor in
        withAnimation(.easeOut(duration: 0.09)) { shake = -direction }
        try? await Task.sleep(for: .milliseconds(90))
        withAnimation(.easeOut(duration: 0.09)) { shake = direction * 0.67 }
        try? await Task.sleep(for: .milliseconds(90))
        withAnimation(.spring(duration: 0.1)) { shake = 0 }
      }
    case .shatter:
      onShatter()
      animation?.cancel()
      animation = Task { @MainActor in await shatter() }
    case .reassembled:
      break
    }
  }

  private func shatter() async {
    if reduceMotion {
      withAnimation(.easeInOut(duration: 0.2)) { opacity = 0.3 }
      try? await Task.sleep(for: .milliseconds(200))
      withAnimation(.easeInOut(duration: 0.2)) { opacity = 1 }
    } else {
      withAnimation(.timingCurve(0.1, 0.6, 0.3, 1, duration: Self.flyOut / .seconds(1))) {
        shardsOut = true
      }
      try? await Task.sleep(for: Self.flyOut)
      withAnimation(.timingCurve(0.6, 0, 0.2, 1, duration: Self.flyBack / .seconds(1))) {
        shardsOut = false
      }
      try? await Task.sleep(for: Self.flyBack)
    }
    guard !Task.isCancelled else { return }
    if let event = state.finishReassembly() { emit(event) }
  }

  /// Leaving the screen mid-animation must not leave the plate stuck in pieces.
  private func reset() {
    animation?.cancel()
    animation = nil
    state = PlateEggState()
    shake = 0
    shardsOut = false
    opacity = 1
  }

  private func emit(_ event: PlateEggEvent) {
    lastEvent = event
    eventCount += 1
  }
}

private struct ShardShape: Shape {
  let polygon: [CGPoint]

  func path(in rect: CGRect) -> Path {
    let scale = min(rect.width, rect.height) / PlateGeometry.viewBox
    return PlateArtwork.polygon(polygon)
      .applying(CGAffineTransform(scaleX: scale, y: scale))
  }
}

private struct PlateEggPreview: View {
  @State var toast: Toast?

  var body: some View {
    PlateEggView { toast = .shattered }
      .frame(width: 180)
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .background(HPColor.background)
      .hpToast($toast)
  }
}

#Preview("Dark") {
  PlateEggPreview().preferredColorScheme(.dark)
}

#Preview("Light") {
  PlateEggPreview().preferredColorScheme(.light)
}
