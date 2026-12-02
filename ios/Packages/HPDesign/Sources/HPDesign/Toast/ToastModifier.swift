import SwiftUI

extension View {
  /// Shows `toast` at the top, announces it to VoiceOver and hides it after `Toast.duration(assistiveTechnology:)`.
  public func hpToast(_ toast: Binding<Toast?>) -> some View {
    modifier(ToastModifier(toast: toast))
  }
}

struct ToastModifier: ViewModifier {
  @Binding var toast: Toast?
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
  @Environment(\.accessibilitySwitchControlEnabled) private var switchControl

  func body(content: Content) -> some View {
    content
      .overlay(alignment: .top) {
        if let toast {
          ToastCapsule(toast: toast) {
            toast.action?.perform()
            self.toast = nil
          }
          .padding(.horizontal)
          .transition(reduceMotion ? .opacity : .move(edge: .top).combined(with: .opacity))
          .task(id: toast.id) {
            AccessibilityNotification.Announcement(String(localized: toast.message)).post()
            try? await Task.sleep(for: toast.duration(assistiveTechnology: voiceOver || switchControl))
            guard !Task.isCancelled, self.toast?.id == toast.id else { return }
            self.toast = nil
          }
        }
      }
      .animation(reduceMotion ? .easeInOut(duration: 0.2) : .spring, value: toast)
  }
}

private struct ToastCapsule: View {
  let toast: Toast
  let onAction: () -> Void

  var body: some View {
    ViewThatFits(in: .horizontal) {
      HStack(spacing: 12) { content }
      VStack(spacing: 4) { content }
    }
    .padding(.horizontal, 20)
    .padding(.vertical, toast.action == nil ? 12 : 0)
    .frame(minHeight: 44)
    // A capsule for one line (radius = half of 44 pt), a rounded card when text wraps at AX sizes.
    .background(.regularMaterial, in: .rect(cornerRadius: 22))
  }

  @ViewBuilder private var content: some View {
    if toast.style == .warning {
        Image(systemName: "exclamationmark.circle")
          .foregroundStyle(HPColor.over)
          .accessibilityHidden(true)
    }
    message
    if let action = toast.action {
      Button(action: onAction) {
        Text(action.title)
          .fontWeight(.semibold)
          .frame(minHeight: 44)
      }
      .tint(HPColor.accent)
    }
  }

  @ViewBuilder private var message: some View {
    if toast.style == .quip {
      Text(toast.message).hpQuip()
    } else {
      Text(toast.message).font(.subheadline)
    }
  }
}

private struct ToastPreview: View {
  @State var toast: Toast?
  let sample: Toast

  var body: some View {
    HPColor.background
      .ignoresSafeArea()
      .hpToast($toast)
      .onAppear { toast = sample }
      .onTapGesture { toast = sample }
  }
}

#Preview("Quip · dark") {
  ToastPreview(sample: .shattered).preferredColorScheme(.dark)
}

#Preview("Action · light") {
  ToastPreview(sample: Toast("Meal deleted", action: ToastAction("Undo") {}))
    .preferredColorScheme(.light)
}

#Preview("Warning · AX5") {
  ToastPreview(sample: Toast("No connection. The meal is saved as a draft.", style: .warning))
    .environment(\.dynamicTypeSize, .accessibility5)
    .preferredColorScheme(.dark)
}
