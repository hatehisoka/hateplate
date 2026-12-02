import Foundation

/// A short message in a capsule at the top of the screen, optionally with one action
/// ("Повернути" after delete, TODAY-04). Quips use New York italic.
public struct Toast: Identifiable, Equatable, Sendable {
  public enum Style: Sendable {
    case plain
    case quip
    case warning
  }

  public let id: UUID
  public let message: LocalizedStringResource
  public let style: Style
  public let action: ToastAction?

  public init(
    _ message: LocalizedStringResource, style: Style = .plain, action: ToastAction? = nil
  ) {
    id = UUID()
    self.message = message
    self.style = style
    self.action = action
  }

  /// The plate easter egg toast (UI-06), an approved quip.
  public static var shattered: Toast {
    Toast(L10n.resource("quip.shattered"), style: .quip)
  }

  public static func == (lhs: Toast, rhs: Toast) -> Bool {
    lhs.id == rhs.id
  }

  /// How long the toast stays: longer when there is something to tap, and longer still with
  /// VoiceOver or Switch Control, so interactive content doesn't vanish before it's reached.
  public func duration(assistiveTechnology: Bool = false) -> Duration {
    switch (action != nil, assistiveTechnology) {
    case (false, false): .seconds(2.5)
    case (false, true): .seconds(5)
    case (true, false): .seconds(5)
    case (true, true): .seconds(10)
    }
  }
}

public struct ToastAction: Sendable {
  public let title: LocalizedStringResource
  public let perform: @MainActor @Sendable () -> Void

  public init(_ title: LocalizedStringResource, perform: @escaping @MainActor @Sendable () -> Void)
  {
    self.title = title
    self.perform = perform
  }
}
