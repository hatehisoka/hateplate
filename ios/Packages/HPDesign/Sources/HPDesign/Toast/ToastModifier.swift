import SwiftUI

extension View {
  /// Shows `toast` at the top, announces it to VoiceOver and hides it after `Toast.duration`.
  public func hpToast(_ toast: Binding<Toast?>) -> some View {
    modifier(ToastModifier(toast: toast))
  }
}

struct ToastModifier: ViewModifier {
  @Binding var toast: Toast?
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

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
            try? await Task.sleep(for: toast.duration)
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
    HStack(spacing: 12) {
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
    .padding(.horizontal, 20)
    .padding(.vertical, toast.action == nil ? 12 : 0)
    .frame(minHeight: 44)
    .background(.regularMaterial, in: .capsule)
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
